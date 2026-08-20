export type KinerjaStaffReportRow = {
  name: string;
  role: string;
  attendance: string;
  presentDays: number;
  lateDays: number;
  completedTasks: number;
  totalTasks: number;
  reviewedTasks: number;
  kpiPercent: number | null;
  timelinessPercent: number | null;
  qualityPercent: number | null;
  responsivenessPercent: number | null;
  documentationPercent: number | null;
  communicationPercent: number | null;
  creativityPercent: number | null;
  status: string;
};

export const reportMetricLabel: Record<keyof Pick<KinerjaStaffReportRow, "timelinessPercent" | "qualityPercent" | "responsivenessPercent" | "documentationPercent" | "communicationPercent" | "creativityPercent">, string> = {
  timelinessPercent: "Ketepatan Waktu",
  qualityPercent: "Kualitas Hasil Kerja",
  responsivenessPercent: "Responsivitas",
  documentationPercent: "Dokumentasi",
  communicationPercent: "Komunikasi",
  creativityPercent: "Kreativitas",
};

export function formatReportPercent(value: number | null) {
  return value === null ? "Belum Dinilai" : `${value}%`;
}

function escapeReportCsvCell(value: unknown) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function buildKinerjaStaffCsv(rows: KinerjaStaffReportRow[], period: string) {
  const headers = ["Nama Staff", "Jabatan/Divisi", "Periode", "Kehadiran Disiplin", "Hari Hadir", "Terlambat", "Tugas Selesai", "Total Tugas", "Tugas Dinilai", "KPI", ...Object.values(reportMetricLabel), "Status Kinerja"];
  const body = rows.map((row) => [
    row.name,
    row.role,
    period,
    row.attendance,
    row.presentDays,
    row.lateDays,
    row.completedTasks,
    row.totalTasks,
    row.reviewedTasks,
    formatReportPercent(row.kpiPercent),
    formatReportPercent(row.timelinessPercent),
    formatReportPercent(row.qualityPercent),
    formatReportPercent(row.responsivenessPercent),
    formatReportPercent(row.documentationPercent),
    formatReportPercent(row.communicationPercent),
    formatReportPercent(row.creativityPercent),
    row.status,
  ]);
  return [headers, ...body].map((line) => line.map(escapeReportCsvCell).join(",")).join("\n");
}

export function buildKinerjaStaffPrintHtml(rows: KinerjaStaffReportRow[], period: string, generatedAt: string) {
  const metricHeaders = Object.values(reportMetricLabel).map((label) => `<th>${escapeHtml(label)}</th>`).join("");
  const tableRows = rows.map((row) => `<tr><td><strong>${escapeHtml(row.name)}</strong><br><span class="muted">${escapeHtml(row.role)}</span></td><td>${escapeHtml(row.attendance)}</td><td>${row.presentDays}</td><td>${row.lateDays}</td><td>${row.completedTasks}/${row.totalTasks}</td><td>${escapeHtml(formatReportPercent(row.kpiPercent))}</td>${[row.timelinessPercent, row.qualityPercent, row.responsivenessPercent, row.documentationPercent, row.communicationPercent, row.creativityPercent].map((value) => `<td>${escapeHtml(formatReportPercent(value))}</td>`).join("")}<td><span class="status">${escapeHtml(row.status)}</span></td></tr>`).join("");
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Kinerja Staff - Puri Intergen Church Work Force</title><style>body{font-family:Arial,sans-serif;color:#172033;padding:28px}h1{margin:0 0 4px;color:#0f172a;font-size:22px}p{margin:4px 0;color:#64748b;font-size:12px}.meta{display:flex;justify-content:space-between;border-bottom:2px solid #d97706;padding-bottom:16px;margin-bottom:20px}table{border-collapse:collapse;width:100%;font-size:10px}th{background:#fff7df;color:#7c4a03;text-align:left;padding:8px;border:1px solid #ead9b0}td{padding:8px;border:1px solid #e2e8f0;vertical-align:top}tr:nth-child(even){background:#fffdf7}.muted{color:#64748b;font-size:9px}.status{display:inline-block;padding:3px 6px;border-radius:10px;background:#fef3c7;color:#92400e;font-weight:600}.footer{margin-top:18px;font-size:10px;color:#94a3b8}@media print{body{padding:10px}thead{display:table-header-group}}</style></head><body><div class="meta"><div><h1>Puri Intergen Church Work Force</h1><p>Laporan Kinerja Staff — detail seluruh staff</p></div><div><p><strong>Periode:</strong> ${escapeHtml(period)}</p><p><strong>Dicetak:</strong> ${escapeHtml(generatedAt)}</p></div></div><table><thead><tr><th>Staff</th><th>Kehadiran</th><th>Hadir</th><th>Terlambat</th><th>Tugas Selesai</th><th>KPI</th>${metricHeaders}<th>Status</th></tr></thead><tbody>${tableRows || `<tr><td colspan="${7 + Object.keys(reportMetricLabel).length}">Belum ada data kinerja staff.</td></tr>`}</tbody></table><div class="footer">Catatan: KPI dan indikator hanya dihitung setelah tugas selesai dan direview admin. Tugas berstatus Tertunda tidak masuk penilaian.</div></body></html>`;
}
