import { createSign } from "node:crypto";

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

type GoogleAccessTokenResponse = {
  access_token?: string;
  expires_in?: number;
  token_type?: string;
  error?: string;
  error_description?: string;
};

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_DRIVE_UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3/files";
const GOOGLE_SHEETS_API_URL = "https://sheets.googleapis.com/v4/spreadsheets";
const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/drive",
  "https://www.googleapis.com/auth/spreadsheets",
];

function toBase64Url(value: string | Uint8Array) {
  return Buffer.from(value).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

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

export function buildServiceAccountAssertion(credentials: ServiceAccountCredentials, nowSeconds = Math.floor(Date.now() / 1000)) {
  const header = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = toBase64Url(JSON.stringify({
    iss: credentials.client_email,
    scope: GOOGLE_SCOPES.join(" "),
    aud: GOOGLE_TOKEN_URL,
    iat: nowSeconds,
    exp: nowSeconds + 3600,
  }));
  const unsignedToken = `${header}.${payload}`;
  const signature = createSign("RSA-SHA256").update(unsignedToken).end().sign(credentials.private_key);
  return `${unsignedToken}.${toBase64Url(signature)}`;
}

async function getGoogleAccessToken(credentials: ServiceAccountCredentials) {
  const assertion = buildServiceAccountAssertion(credentials);
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const body = await response.json() as GoogleAccessTokenResponse;
  if (!response.ok || !body.access_token) {
    throw new Error(`Google OAuth gagal: ${body.error_description ?? body.error ?? `HTTP ${response.status}`}`);
  }
  return body.access_token;
}

export function isGoogleSheetsApiDisabledError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const normalized = message.toLowerCase();
  return normalized.includes("google sheets api belum diaktifkan")
    || normalized.includes("google sheets api has not been used")
    || normalized.includes("sheets.googleapis.com") && normalized.includes("disabled")
    || normalized.includes("sheets.googleapis.com") && normalized.includes("not enabled");
}

async function googleRequest<T>(url: string, init: RequestInit, accessToken: string) {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      authorization: `Bearer ${accessToken}`,
    },
  });
  const body = await response.json().catch(() => ({})) as T & { error?: { message?: string } };
  if (!response.ok) {
    const rawMsg = body.error?.message ?? "";
    if (response.status === 403 && (rawMsg.toLowerCase().includes("has not been used") || rawMsg.toLowerCase().includes("disabled") || rawMsg.toLowerCase().includes("is not enabled"))) {
      throw new Error(`Google Sheets API belum diaktifkan pada project Google Cloud akun layanan Anda (Project ID 867083474725). Aktifkan terlebih dahulu di https://console.developers.google.com/apis/api/sheets.googleapis.com/overview?project=867083474725, lalu tunggu beberapa menit dan coba kembali.`);
    }
    throw new Error(`Google API gagal (${response.status}): ${rawMsg || "periksa ID tujuan dan akses akun layanan."}`);
  }
  return body;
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
  const rawCredentials = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!rawCredentials) throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON belum dikonfigurasi.");
  const credentials = parseServiceAccountCredentials(rawCredentials);
  const accessToken = await getGoogleAccessToken(credentials);

  // Validate folder metadata first to ensure it's a genuine folder (not a spreadsheet or file)
  try {
    const folderMeta = await googleRequest<{ mimeType?: string; name?: string }>(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}?fields=mimeType,name`,
      { method: "GET" },
      accessToken,
    );
    if (folderMeta.mimeType && folderMeta.mimeType !== "application/vnd.google-apps.folder") {
      throw new Error(`ID Google Drive "${folderId}" adalah file/spreadsheet ("${folderMeta.name || 'tanpa nama'}"), bukan folder Google Drive. Harap masukkan ID folder Google Drive yang benar.`);
    }
  } catch (err: any) {
    if (err.message && err.message.includes("bukan folder")) {
      throw err;
    }
    throw new Error(`Gagal memverifikasi Folder ID Google Drive "${folderId}": ${err.message || "Pastikan Folder ID benar dan akun layanan (service account) memiliki hak akses Editor."}`);
  }

  const timestamp = snapshot.generatedAt.replace(/[:.]/g, "-");
  const metadata = JSON.stringify({
    name: `backup-absensi-${timestamp}.json`,
    mimeType: "application/json",
    parents: [folderId],
  });
  const boundary = `backup_${Date.now().toString(36)}`;
  const multipartBody = [
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(snapshot, null, 2)}\r\n`,
    `--${boundary}--`,
  ].join("");
  let file: { id?: string; name?: string; webViewLink?: string };
  try {
    file = await googleRequest<{ id?: string; name?: string; webViewLink?: string }>(
      `${GOOGLE_DRIVE_UPLOAD_URL}?uploadType=multipart&fields=id,name,webViewLink,createdTime`,
      {
        method: "POST",
        headers: { "content-type": `multipart/related; boundary=${boundary}` },
        body: multipartBody,
      },
      accessToken,
    );
  } catch (err: any) {
    const msg = err.message || "";
    if (msg.includes("storage quota") || msg.includes("Service Accounts do not have storage quota")) {
      throw new Error(
        `Google Drive menolak penyimpanan file karena Akun Layanan (Service Account: ${credentials.client_email}) tidak memiliki kuota penyimpanan My Drive sendiri. ` +
        `Solusi: (1) Gunakan Google Sheets sebagai tujuan utama backup (karena akun layanan dapat menulis baris spreadsheet tanpa memakan kuota file Drive), ` +
        `atau (2) Gunakan Shared Drive (Google Workspace) dan berikan akses Editor kepada akun layanan pada folder di Shared Drive tersebut.`
      );
    }
    throw err;
  }
  return {
    kind: "drive" as const,
    id: file.id ?? "",
    name: file.name ?? "",
    url: file.webViewLink ?? `https://drive.google.com/open?id=${file.id ?? ""}`,
    serviceAccountEmail: credentials.client_email,
  };
}

export function extractGoogleId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  // Check if input is a URL like https://docs.google.com/spreadsheets/d/1AbC.../edit or https://drive.google.com/drive/folders/1XyZ...
  const match = trimmed.match(/(?:\/d\/|\/folders\/|=)([a-zA-Z0-9-_]{20,})/);
  if (match && match[1]) {
    return match[1];
  }
  // If it's already a clean ID token (alphanumeric, dashes, underscores, typically 20+ chars)
  if (/^[a-zA-Z0-9-_]{15,64}$/.test(trimmed)) {
    return trimmed;
  }
  throw new Error(`Format ID Google tidak valid: "${trimmed.slice(0, 30)}...". Masukkan ID pendek atau salin URL Google Drive/Sheets secara lengkap.`);
}

export async function uploadSnapshotToSheet(spreadsheetId: string, snapshot: BackupSnapshot) {
  const rawCredentials = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!rawCredentials) throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON belum dikonfigurasi.");
  const credentials = parseServiceAccountCredentials(rawCredentials);
  const accessToken = await getGoogleAccessToken(credentials);
  const title = `Backup_${snapshot.generatedAt.slice(0, 10).replace(/-/g, "")}_${snapshot.generatedAt.slice(11, 16).replace(":", "")}`;
  const created = await googleRequest<{ replies?: Array<{ addSheet?: { properties?: { title?: string } } }> }>(
    `${GOOGLE_SHEETS_API_URL}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ requests: [{ addSheet: { properties: { title } } }] }),
    },
    accessToken,
  );
  const sheetTitle = created.replies?.[0]?.addSheet?.properties?.title ?? title;
  const range = `'${sheetTitle.replace(/'/g, "''")}'!A1`;
  await googleRequest(
    `${GOOGLE_SHEETS_API_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
    {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ values: snapshotToRows(snapshot) }),
    },
    accessToken,
  );
  return {
    kind: "sheet" as const,
    id: spreadsheetId,
    name: sheetTitle,
    url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    serviceAccountEmail: credentials.client_email,
  };
}
