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
  const totalStaff = rows.length;
  const avgKpi = totalStaff > 0 ? Math.round(rows.reduce((acc, r) => acc + (r.kpiPercent ?? 0), 0) / totalStaff) : 0;
  const totalCompleted = rows.reduce((acc, r) => acc + r.completedTasks, 0);
  const totalTasks = rows.reduce((acc, r) => acc + r.totalTasks, 0);

  const metricHeaders = Object.values(reportMetricLabel).map((label) => `<th>${escapeHtml(label)}</th>`).join("");
  const tableRows = rows.map((row) => `<tr><td><strong>${escapeHtml(row.name)}</strong><br><span class="muted">${escapeHtml(row.role)}</span></td><td>${escapeHtml(row.attendance)}</td><td>${row.presentDays}</td><td>${row.lateDays}</td><td>${row.completedTasks}/${row.totalTasks}</td><td><strong>${escapeHtml(formatReportPercent(row.kpiPercent))}</strong></td>${[row.timelinessPercent, row.qualityPercent, row.responsivenessPercent, row.documentationPercent, row.communicationPercent, row.creativityPercent].map((value) => `<td>${escapeHtml(formatReportPercent(value))}</td>`).join("")}<td><span class="status">${escapeHtml(row.status)}</span></td></tr>`).join("");

  const summaryCards = `
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:24px;">
      <div style="background:linear-gradient(135deg,#17233d,#223252);color:#fff;padding:16px;border-radius:12px;">
        <p style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#93c5fd;margin:0;">Total Staff</p>
        <p style="font-size:22px;font-weight:700;margin:6px 0 0;">${totalStaff}</p>
        <p style="font-size:9px;color:#cbd5e1;margin:4px 0 0;">Aktif dalam periode laporan</p>
      </div>
      <div style="background:linear-gradient(135deg,#b45309,#d97706);color:#fff;padding:16px;border-radius:12px;">
        <p style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#fde68a;margin:0;">Rata-Rata KPI</p>
        <p style="font-size:22px;font-weight:700;margin:6px 0 0;">${avgKpi}%</p>
        <p style="font-size:9px;color:#fef3c7;margin:4px 0 0;">Berdasarkan bobot 6 indikator</p>
      </div>
      <div style="background:linear-gradient(135deg,#047857,#059669);color:#fff;padding:16px;border-radius:12px;">
        <p style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#a7f3d0;margin:0;">Tugas Selesai</p>
        <p style="font-size:22px;font-weight:700;margin:6px 0 0;">${totalCompleted} / ${totalTasks}</p>
        <p style="font-size:9px;color:#d1fae5;margin:4px 0 0;">Total penyelesaian tugas</p>
      </div>
      <div style="background:linear-gradient(135deg,#475569,#64748b);color:#fff;padding:16px;border-radius:12px;">
        <p style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#e2e8f0;margin:0;">Status Laporan</p>
        <p style="font-size:16px;font-weight:700;margin:6px 0 0;">Verified &amp; Active</p>
        <p style="font-size:9px;color:#f1f5f9;margin:4px 0 0;">Puri Intergen Church Work Force</p>
      </div>
    </div>
  `;

  const visualBars = rows.map(row => {
    const kpi = row.kpiPercent ?? 0;
    const color = kpi >= 85 ? '#059669' : kpi >= 70 ? '#d97706' : '#dc2626';
    return `
      <div style="margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;">
          <strong>${escapeHtml(row.name)}</strong>
          <span>KPI: <strong>${kpi}%</strong></span>
        </div>
        <div style="background:#e2e8f0;border-radius:6px;height:8px;overflow:hidden;">
          <div style="background:${color};width:${kpi}%;height:100%;border-radius:6px;"></div>
        </div>
      </div>
    `;
  }).join("");

  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Kinerja Staff Dashboard - Puri Intergen Church Work Force</title><style>body{font-family:Arial,sans-serif;color:#172033;padding:28px;background:#f8fafc}h1{margin:0 0 4px;color:#0f172a;font-size:22px}p{margin:4px 0;color:#64748b;font-size:12px}.meta{display:flex;justify-content:space-between;border-bottom:2px solid #d97706;padding-bottom:16px;margin-bottom:20px;background:#fff;padding:16px;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.05)}.card{background:#fff;padding:16px;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.05);margin-bottom:20px}table{border-collapse:collapse;width:100%;font-size:10px;background:#fff}th{background:#fff7df;color:#7c4a03;text-align:left;padding:8px;border:1px solid #ead9b0}td{padding:8px;border:1px solid #e2e8f0;vertical-align:top}tr:nth-child(even){background:#fffdf7}.muted{color:#64748b;font-size:9px}.status{display:inline-block;padding:3px 6px;border-radius:10px;background:#fef3c7;color:#92400e;font-weight:600}.footer{margin-top:18px;font-size:10px;color:#94a3b8}@media print{body{padding:10px;background:#fff}thead{display:table-header-group}.card{box-shadow:none;border:1px solid #e2e8f0}}</style></head><body><div class="meta"><div><h1>Puri Intergen Church Work Force</h1><p>Dashboard Laporan Kinerja Staff &amp; Analitik Operasional</p></div><div style="text-align:right;"><p><strong>Periode:</strong> ${escapeHtml(period)}</p><p><strong>Dicetak:</strong> ${escapeHtml(generatedAt)}</p></div></div>${summaryCards}<div class="card"><h3 style="margin:0 0 12px;font-size:14px;color:#17233d;">Grafik Perbandingan Kinerja Staff (KPI %)</h3><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;">${visualBars}</div></div><div class="card"><h3 style="margin:0 0 12px;font-size:14px;color:#17233d;">Tabel Rincian Kinerja &amp; Indikator Staff</h3><table><thead><tr><th>Staff</th><th>Kehadiran</th><th>Hadir</th><th>Terlambat</th><th>Tugas Selesai</th><th>KPI</th>${metricHeaders}<th>Status</th></tr></thead><tbody>${tableRows || `<tr><td colspan="${7 + Object.keys(reportMetricLabel).length}">Belum ada data kinerja staff.</td></tr>`}</tbody></table></div><div class="footer">Catatan: Laporan ini dihasilkan otomatis oleh sistem Puri Intergen Church Work Force. KPI dihitung berdasarkan 6 indikator utama (Ketepatan Waktu, Kualitas, Responsivitas, Dokumentasi, Komunikasi, Kreativitas) dengan pengecualian tugas Tertunda. Tugas berstatus Tertunda tidak masuk penilaian.</div></body></html>`;
}
