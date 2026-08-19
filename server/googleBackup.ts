import { createSign } from "crypto";

export type BackupSnapshot = {
  generatedAt: string;
  generatedBy: string;
  tables: {
    staff_profiles?: Array<Record<string, unknown>>;
    tasks?: Array<Record<string, unknown>>;
    kpi_summary?: Array<Record<string, unknown>>;
    task_activities?: Array<Record<string, unknown>>;
    room_bookings?: Array<Record<string, unknown>>;
    [key: string]: Array<Record<string, unknown>> | undefined;
  };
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
const GOOGLE_SHEETS_API_URL = "https://sheets.googleapis.com/v4/spreadsheets";
const GOOGLE_SCOPES = [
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
      const matchProj = rawMsg.match(/project\s+(\d+|\w+)/i);
      const projectId = matchProj ? matchProj[1] : "867083474725";
      throw new Error(`Google Sheets API belum diaktifkan pada project Google Cloud akun layanan Anda (Project ID: ${projectId}). Aktifkan terlebih dahulu di https://console.developers.google.com/apis/api/sheets.googleapis.com/overview?project=${projectId}, lalu tunggu beberapa menit dan coba kembali.`);
    }
    throw new Error(`Google API gagal (${response.status}): ${rawMsg || "periksa Spreadsheet ID dan pastikan akun layanan (service account) memiliki hak akses Editor."}`);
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
    if (!records) continue;
    rows.push([`TABLE: ${tableName}`]);
    const columns = Array.from(new Set(records.flatMap((record: any) => Object.keys(record))));
    if (columns.length === 0) {
      rows.push(["(kosong)"]);
      rows.push([]);
      continue;
    }
    rows.push(columns);
    for (const record of records) rows.push(columns.map((column: string) => toCellValue(record[column])));
    rows.push([]);
  }
  return rows;
}

export function extractGoogleId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  const match = trimmed.match(/(?:\/d\/|\/folders\/|=)([a-zA-Z0-9-_]{20,})/);
  if (match && match[1]) {
    return match[1];
  }
  if (/^[a-zA-Z0-9-_]{15,64}$/.test(trimmed)) {
    return trimmed;
  }
  throw new Error(`Format ID Google tidak valid: "${trimmed.slice(0, 30)}...". Masukkan Spreadsheet ID pendek atau salin URL Google Sheets secara lengkap.`);
}

export async function uploadSnapshotToSheet(spreadsheetId: string, snapshot: BackupSnapshot) {
  const rawCredentials = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!rawCredentials) throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON belum dikonfigurasi.");
  const credentials = parseServiceAccountCredentials(rawCredentials);
  const accessToken = await getGoogleAccessToken(credentials);
  const cleanId = extractGoogleId(spreadsheetId);

  const staffList = snapshot.tables.staff_profiles ?? [];
  const taskList = snapshot.tables.tasks ?? [];
  const kpiList = snapshot.tables.kpi_summary ?? [];
  const activityList = snapshot.tables.task_activities ?? [];
  const bookingList = snapshot.tables.room_bookings ?? [];

  // 1. Karyawan Tab Data
  const karyawanRows: Array<Array<string | number | boolean>> = [
    ["Nama", "Divisi", "Jabatan", "Kode Akses", "Status", "Dibuat"]
  ];
  for (const s of staffList) {
    karyawanRows.push([
      String(s.name ?? ""),
      String(s.division ?? ""),
      String(s.roleTitle ?? "Staff"),
      String(s.accessCode ?? "-"),
      String(s.status ?? "active"),
      String(s.createdAt ?? ""),
    ]);
  }

  // 2. Tugas Tab Data (Diperluas dengan Deskripsi, Catatan Admin/Review, dan Catatan Tugas)
  const tugasRows: Array<Array<string | number | boolean>> = [
    ["Judul", "Assignee", "Divisi", "Kategori", "Sub-Kategori", "Prioritas", "Status", "Estimasi", "Deadline", "Selesai", "Poin", "Catatan/Deskripsi", "Catatan Review Admin", "Bukti Foto"]
  ];
  for (const t of taskList) {
    tugasRows.push([
      String(t.title ?? ""),
      String(t.assigneeName ?? t.assignee ?? ""),
      String(t.division ?? ""),
      String(t.category ?? ""),
      String(t.subCategory ?? ""),
      String(t.priority ?? "medium"),
      String(t.status ?? ""),
      String(t.estimatedDate ?? ""),
      String(t.deadline ?? ""),
      String(t.completedDate ?? ""),
      Number(t.points ?? t.earnedPoints ?? 0),
      String(t.description ?? t.notes ?? "-"),
      String(t.adminReviewNotes ?? "-"),
      String(t.proofPhotoUrl ?? "-"),
    ]);
  }

  // 3. KPI Tab Data
  const kpiRows: Array<Array<string | number | boolean>> = [
    ["Nama", "Divisi", "Total", "Selesai", "Total Poin", "Rata²", "Tepat Waktu", "Skor KPI", "Grade"]
  ];
  for (const k of kpiList) {
    kpiRows.push([
      String(k.name ?? ""),
      String(k.division ?? ""),
      Number(k.totalTasks ?? 0),
      Number(k.completedTasks ?? 0),
      Number(k.totalPoints ?? 0),
      Number(k.averagePoints ?? 0),
      Number(k.onTimeCount ?? 0),
      Number(k.kpiScore ?? 0),
      String(k.grade ?? "B"),
    ]);
  }

  // 4. Riwayat & Foto Tab Data (Memuat Riwayat Aktivitas Utama + Aktivitas Tambahan / Progress Notes / Catatan)
  const riwayatRows: Array<Array<string | number | boolean>> = [
    ["Tugas / Aktivitas", "Aksi", "Oleh", "Peran", "Catatan / Note", "Foto Bukti", "Waktu"]
  ];
  // Masukkan task activities terlebih dahulu
  for (const a of activityList) {
    riwayatRows.push([
      String(a.taskTitle ? `${a.taskTitle} -> ${a.activityTitle ?? ""}` : (a.activityTitle ?? a.taskId ?? "")),
      String(a.action ?? "Aktivitas Tambahan"),
      String(a.actorName ?? "-"),
      String(a.actorRole ?? "-"),
      String(a.notes ?? a.description ?? "-"),
      String(a.photoUrl ?? "-"),
      String(a.createdAt ?? ""),
    ]);
  }
  // Tambahkan juga riwayat dari tugas yang sudah selesai atau memiliki catatan review
  for (const t of taskList) {
    if (t.adminReviewNotes) {
      riwayatRows.push([
        String(t.title ?? ""),
        "Review Atasan",
        "Admin / Supervisor",
        "Admin",
        String(t.adminReviewNotes),
        String(t.proofPhotoUrl ?? "-"),
        String(t.completedDate ?? t.updatedAt ?? ""),
      ]);
    }
  }

  // 5. Pemesanan Ruangan Tab Data
  const bookingRows: Array<Array<string | number | boolean>> = [
    ["Booking ID", "Nama", "No HP", "Telegram", "Notif Aktif", "Ruangan", "Tanggal", "Mulai", "Selesai", "Keperluan", "Status", "Alasan Tolak", "Dibuat"]
  ];
  for (const b of bookingList) {
    bookingRows.push([
      String(b.bookingCode ?? ""),
      String(b.applicantName ?? ""),
      String(b.phone ?? ""),
      String(b.telegramId ?? "-"),
      String(b.telegramNotification === false ? "Tidak" : "Aktif"),
      String(b.roomNames ?? b.roomName ?? ""),
      String(b.eventDate ?? ""),
      String(b.startTime ?? ""),
      String(b.endTime ?? ""),
      String(b.eventPurpose ?? ""),
      String(b.status ?? "Pending"),
      String(b.rejectionReason ?? ""),
      String(b.createdAt ?? ""),
    ]);
  }

  const tabsToSync = [
    { title: "Karyawan", values: karyawanRows },
    { title: "Tugas", values: tugasRows },
    { title: "KPI", values: kpiRows },
    { title: "Riwayat & Foto", values: riwayatRows },
    { title: "Pemesanan Ruangan", values: bookingRows },
  ];

  const meta = await googleRequest<{ sheets?: Array<{ properties?: { title?: string; sheetId?: number } }> }>(
    `${GOOGLE_SHEETS_API_URL}/${encodeURIComponent(cleanId)}`,
    { method: "GET" },
    accessToken,
  );

  const existingSheets = meta.sheets ?? [];
  const existingTitles = new Set(existingSheets.map(s => s.properties?.title).filter(Boolean));

  for (const tab of tabsToSync) {
    let targetSheetTitle = tab.title;
    if (!existingTitles.has(targetSheetTitle)) {
      try {
        await googleRequest(
          `${GOOGLE_SHEETS_API_URL}/${encodeURIComponent(cleanId)}:batchUpdate`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ requests: [{ addSheet: { properties: { title: targetSheetTitle } } }] }),
          },
          accessToken,
        );
      } catch {
        targetSheetTitle = `${tab.title}_${Date.now().toString().slice(-4)}`;
        await googleRequest(
          `${GOOGLE_SHEETS_API_URL}/${encodeURIComponent(cleanId)}:batchUpdate`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ requests: [{ addSheet: { properties: { title: targetSheetTitle } } }] }),
          },
          accessToken,
        ).catch(() => {});
      }
    }

    const range = `'${targetSheetTitle.replace(/'/g, "''")}'!A1`;
    await googleRequest(
      `${GOOGLE_SHEETS_API_URL}/${encodeURIComponent(cleanId)}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
      {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ values: tab.values }),
      },
      accessToken,
    );
  }

  return {
    kind: "sheet" as const,
    id: cleanId,
    name: "5 Tab (Karyawan, Tugas dengan Catatan, KPI, Riwayat & Foto + Aktivitas, Pemesanan Ruangan)",
    url: `https://docs.google.com/spreadsheets/d/${cleanId}/edit`,
    serviceAccountEmail: credentials.client_email,
  };
}
