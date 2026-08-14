import { google } from "googleapis";
import { Readable } from "node:stream";

export type BackupSnapshot = {
  generatedAt: string;
  generatedBy: string;
  tables: Record<string, Array<Record<string, unknown>>>;
};

type ServiceAccountCredentials = {
  client_email: string;
  private_key: string;
  project_id?: string;
};

function normalizePrivateKey(privateKey: string) {
  return privateKey
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN\s*PRIVATE\s*KEY-----/g, "-----BEGIN PRIVATE KEY-----")
    .replace(/-----END\s*PRIVATE\s*KEY-----/g, "-----END PRIVATE KEY-----");
}

export function parseServiceAccountCredentials(raw: string): ServiceAccountCredentials {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON bukan JSON yang valid.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON harus berupa object JSON.");
  }

  const candidate = parsed as Partial<ServiceAccountCredentials>;
  if (!candidate.client_email || !candidate.private_key) {
    throw new Error("JSON Service Account harus memiliki client_email dan private_key.");
  }

  return {
    client_email: candidate.client_email,
    private_key: normalizePrivateKey(candidate.private_key),
    project_id: candidate.project_id,
  };
}

export function createGoogleClients() {
  const rawCredentials = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!rawCredentials) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON belum dikonfigurasi.");
  }

  const credentials = parseServiceAccountCredentials(rawCredentials);
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: [
      "https://www.googleapis.com/auth/drive",
      "https://www.googleapis.com/auth/spreadsheets",
    ],
  });

  return {
    drive: google.drive({ version: "v3", auth }),
    sheets: google.sheets({ version: "v4", auth }),
    serviceAccountEmail: credentials.client_email,
  };
}

function toCellValue(value: unknown): string | number | boolean {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  return JSON.stringify(value);
}

export function snapshotToRows(snapshot: BackupSnapshot) {
  const rows: Array<Array<string | number | boolean>> = [
    ["PURI INTERGEN CHURCH — BACKUP DATA"],
    ["Dibuat pada", snapshot.generatedAt],
    ["Dibuat oleh", snapshot.generatedBy],
    [],
  ];

  for (const [tableName, records] of Object.entries(snapshot.tables)) {
    rows.push([`TABLE: ${tableName}`]);
    const columns = Array.from(new Set(records.flatMap(record => Object.keys(record))));
    if (columns.length === 0) {
      rows.push(["(kosong)"]);
      rows.push([]);
      continue;
    }
    rows.push(columns);
    for (const record of records) rows.push(columns.map(column => toCellValue(record[column])));
    rows.push([]);
  }

  return rows;
}

export async function uploadSnapshotToDrive(folderId: string, snapshot: BackupSnapshot) {
  const { drive, serviceAccountEmail } = createGoogleClients();
  const timestamp = snapshot.generatedAt.replace(/[:.]/g, "-");
  const file = await drive.files.create({
    requestBody: {
      name: `backup-absensi-${timestamp}.json`,
      mimeType: "application/json",
      parents: [folderId],
    },
    media: {
      mimeType: "application/json",
      body: Readable.from([JSON.stringify(snapshot, null, 2)]),
    },
    fields: "id,name,webViewLink,createdTime",
  });

  return {
    kind: "drive" as const,
    id: file.data.id ?? "",
    name: file.data.name ?? "",
    url: file.data.webViewLink ?? `https://drive.google.com/open?id=${file.data.id ?? ""}`,
    serviceAccountEmail,
  };
}

export async function uploadSnapshotToSheet(spreadsheetId: string, snapshot: BackupSnapshot) {
  const { sheets, serviceAccountEmail } = createGoogleClients();
  const title = `Backup_${snapshot.generatedAt.slice(0, 10).replace(/-/g, "")}_${snapshot.generatedAt.slice(11, 16).replace(":", "")}`;
  const created = await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: [{ addSheet: { properties: { title } } }] },
  });
  const sheetTitle = created.data.replies?.[0]?.addSheet?.properties?.title ?? title;
  const rows = snapshotToRows(snapshot);

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${sheetTitle}'!A1`,
    valueInputOption: "RAW",
    requestBody: { values: rows },
  });

  return {
    kind: "sheet" as const,
    id: spreadsheetId,
    name: sheetTitle,
    url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    serviceAccountEmail,
  };
}
