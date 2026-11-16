import {
  normalizeAttendanceDate,
  resolveAttendancePeriod,
  summarizeAttendance,
  type AttendanceInputRow,
  type AttendancePeriod,
} from "@shared/attendancePolicy";

export const ATTENDANCE_FORMULA_DESCRIPTION =
  "Hari kerja adalah Senin–Jumat dalam periode inklusif; Sabtu/Minggu tidak dihitung. Total hadir = tepat waktu + terlambat (check-in dan check-out lengkap). Kehadiran = total hadir ÷ total hari kerja × 100%. Disiplin hadir = tepat waktu ÷ total hari kerja × 100%; terlambat tetap hadir, tetapi menurunkan disiplin. Catatan tidak lengkap ditandai Perlu Diperhatikan, tidak dihitung hadir, dan termasuk total tidak hadir.";

export const ATTENDANCE_UNMAPPED_DESCRIPTION =
  "Data absensi belum terpetakan. Nilai 0% berarti belum ada kehadiran tercatat pada sumber yang tersedia, bukan konfirmasi bahwa staff tidak hadir sepanjang periode. Hari tidak hadir belum dapat diverifikasi; minta Admin memeriksa pemetaan nama dan dataset.";

export type AttendanceStats = Pick<
  ReturnType<typeof summarizeAttendance>,
  | "totalDays"
  | "presentDays"
  | "onTimeDays"
  | "lateDays"
  | "absentDays"
  | "incompleteDays"
  | "attendanceRate"
  | "disciplineRate"
  | "punctualityRate"
>;

type StaffProfile = {
  personName?: string | null;
  name?: string | null;
  jabatan?: string | null;
  divisi?: string | null;
};
export type AdminAttendanceData = {
  datasetAvailable?: boolean;
  staffList?: Array<
    Partial<AttendanceStats> & { name: string; attendanceMatched?: boolean }
  >;
  attendanceRecords?: Array<AttendanceInputRow & { staff: string }>;
  attendanceOverview?: {
    dateRangeStart?: string;
    dateRangeEnd?: string;
    totalWorkdays?: number;
    datasetAvailable?: boolean;
  };
};
export type StaffAttendanceData = {
  datasetAvailable?: boolean;
  profileMapped?: boolean;
  attendanceMatched?: boolean;
  attendance?: AttendanceInputRow[];
  attendanceSummary?: Partial<AttendanceStats>;
};

/** Exact identity comparison only; whitespace/case differences are harmless, substrings are not. */
export function normalizeAttendanceStaffName(value: unknown): string {
  return String(value ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("id-ID");
}

function hasCompleteStats(
  value: Partial<AttendanceStats> | undefined,
  totalDays: number
): value is AttendanceStats {
  const keys: Array<keyof AttendanceStats> = [
    "totalDays",
    "presentDays",
    "onTimeDays",
    "lateDays",
    "absentDays",
    "incompleteDays",
    "attendanceRate",
    "disciplineRate",
    "punctualityRate",
  ];
  return Boolean(
    value &&
      keys.every(
        key =>
          typeof value[key] === "number" &&
          Number.isFinite(value[key]) &&
          value[key]! >= 0
      ) &&
      value.totalDays === totalDays &&
      value.presentDays === value.onTimeDays! + value.lateDays! &&
      value.absentDays === totalDays - value.presentDays!
  );
}

export function buildAdminAttendanceView(
  profiles: StaffProfile[],
  data?: AdminAttendanceData,
  requested?: AttendancePeriod
) {
  const rawRecords = data?.attendanceRecords ?? [];
  const overview = data?.attendanceOverview;
  const period = resolveAttendancePeriod(
    rawRecords,
    requested?.startDate || overview?.dateRangeStart,
    requested?.endDate || overview?.dateRangeEnd
  );
  const availableFlag = data?.datasetAvailable ?? overview?.datasetAvailable;
  const available =
    availableFlag !== false &&
    Boolean(
      data &&
        period.startDate &&
        period.endDate &&
        (availableFlag === true || rawRecords.length || data.staffList?.length)
    );
  const effectivePeriod = available ? period : { startDate: "", endDate: "" };
  const summaries = new Map(
    (data?.staffList ?? []).map(row => [
      normalizeAttendanceStaffName(row.name),
      row,
    ])
  );
  const grouped = new Map<string, AttendanceInputRow[]>();
  for (const row of rawRecords) {
    const name = normalizeAttendanceStaffName(row.staff);
    const rows = grouped.get(name) ?? [];
    rows.push(row);
    grouped.set(name, rows);
  }
  const staff = profiles.map(profile => {
    const name = String(profile.personName ?? profile.name ?? "").trim();
    const key = normalizeAttendanceStaffName(name);
    const fallback = summarizeAttendance(
      available ? (grouped.get(key) ?? []) : [],
      effectivePeriod
    );
    const summary = summaries.get(key);
    const stats: AttendanceStats =
      available && hasCompleteStats(summary, fallback.totalDays)
        ? summary
        : fallback;
    return {
      ...stats,
      name,
      role: profile.jabatan || profile.divisi || "Staff",
      initials: name
        .split(/\s+/)
        .map(part => part[0] || "")
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      attendance: available ? `${stats.disciplineRate}%` : "Belum ada data",
      attendancePercent: available
        ? `${stats.attendanceRate}%`
        : "Belum ada data",
      late: stats.lateDays,
      incomplete: stats.incompleteDays,
      datasetAvailable: available,
      attendanceMatched:
        available &&
        (summary?.attendanceMatched ?? (grouped.get(key)?.length ?? 0) > 0),
      records: fallback.records,
      trend: stats.disciplineRate >= 85 ? "up" : "down",
      tone:
        stats.disciplineRate < 80
          ? "rose"
          : stats.disciplineRate < 85
            ? "amber"
            : "emerald",
    };
  });
  return {
    available,
    period: effectivePeriod,
    totalWorkdays:
      staff[0]?.totalDays ?? summarizeAttendance([], effectivePeriod).totalDays,
    staff,
  };
}

export function buildStaffAttendanceView(
  data: StaffAttendanceData | undefined,
  period: AttendancePeriod
) {
  const available =
    data?.datasetAvailable === true && data.profileMapped !== false;
  const fallback = summarizeAttendance(
    available ? (data?.attendance ?? []) : [],
    available ? period : { startDate: "", endDate: "" }
  );
  const stats: AttendanceStats =
    available && hasCompleteStats(data?.attendanceSummary, fallback.totalDays)
      ? data.attendanceSummary
      : fallback;
  return {
    ...stats,
    available,
    attendanceMatched:
      data?.attendanceMatched ?? (data?.attendance?.length ?? 0) > 0,
    records: fallback.records,
  };
}

export function attendancePeriodLabel(period: AttendancePeriod) {
  const start = normalizeAttendanceDate(period.startDate);
  const end = normalizeAttendanceDate(period.endDate);
  const display = (date: string) =>
    `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
  return start && end
    ? `${display(start)}–${display(end)}`
    : "Belum ada data absensi";
}

export type AttendanceSummaryExportRow = AttendanceStats & {
  name: string;
  role: string;
  datasetAvailable: boolean;
  attendanceMatched?: boolean;
};
const summaryHeaders = [
  "Nama Staff",
  "Jabatan/Divisi",
  "Total hari kerja (Senin–Jumat)",
  "Total hadir (termasuk terlambat)",
  "Tepat waktu",
  "Terlambat (hari)",
  "Tidak hadir",
  "Catatan perlu diperhatikan",
  "Kehadiran %",
  "Disiplin hadir %",
  "Status pemetaan absensi",
];
function attendanceSummaryCells(
  row: AttendanceSummaryExportRow
): Array<string | number> {
  return [
    row.name,
    row.role,
    ...[
      row.totalDays,
      row.presentDays,
      row.onTimeDays,
      row.lateDays,
      row.attendanceMatched === false ? "Belum terpetakan" : row.absentDays,
      row.incompleteDays,
    ].map(value => (row.datasetAvailable ? value : "—")),
    row.datasetAvailable ? `${row.attendanceRate}%` : "Belum ada data",
    row.datasetAvailable ? `${row.disciplineRate}%` : "Belum ada data",
    row.datasetAvailable
      ? row.attendanceMatched === false
        ? ATTENDANCE_UNMAPPED_DESCRIPTION
        : "Terpetakan"
      : "Dataset belum tersedia",
  ];
}
export function buildAttendanceSummaryCsv(
  rows: AttendanceSummaryExportRow[],
  periodLabel: string
) {
  const quote = (value: unknown) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;
  return [
    ["Periode", ...summaryHeaders],
    ...rows.map(row => [periodLabel, ...attendanceSummaryCells(row)]),
  ]
    .map(cells => cells.map(quote).join(","))
    .join("\n");
}
export function buildAttendanceSummaryPrintHtml(
  rows: AttendanceSummaryExportRow[],
  periodLabel: string,
  generatedAt: string
) {
  const html = (value: unknown) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  const body = rows
    .map(
      row =>
        `<tr>${attendanceSummaryCells(row)
          .map(value => `<td>${html(value)}</td>`)
          .join("")}</tr>`
    )
    .join("");
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Ringkasan Kehadiran per Staff</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#172033}h1{font-size:22px}p{font-size:11px;line-height:1.6}table{width:100%;border-collapse:collapse;font-size:10px}th,td{padding:8px;border:1px solid #e2e8f0;text-align:left}th{background:#fff7ed}thead{display:table-header-group}@media print{@page{size:landscape;margin:12mm}body{padding:0}}</style></head><body><h1>Ringkasan Kehadiran per Staff</h1><p><strong>Periode aktif:</strong> ${html(periodLabel)}<br><strong>Dicetak:</strong> ${html(generatedAt)}</p><p>${html(ATTENDANCE_FORMULA_DESCRIPTION)}</p><table><thead><tr>${summaryHeaders.map(header => `<th>${html(header)}</th>`).join("")}</tr></thead><tbody>${body || `<tr><td colspan="${summaryHeaders.length}">Belum ada data staff.</td></tr>`}</tbody></table></body></html>`;
}
