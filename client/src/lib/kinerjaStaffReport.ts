import {
  ATTENDANCE_FORMULA_DESCRIPTION,
  ATTENDANCE_UNMAPPED_DESCRIPTION,
} from "./attendanceDisplay";

export type KinerjaStaffReportRow = {
  name: string;
  role: string;
  /** Legacy label retained for compatibility: this is discipline, not attendance rate. */
  attendance: string;
  totalDays?: number;
  onTimeDays?: number;
  absentDays?: number;
  incompleteDays?: number;
  attendanceRate?: number;
  disciplineRate?: number;
  attendancePercent?: string;
  datasetAvailable?: boolean;
  attendanceMatched?: boolean;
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
  checklistDisciplinePercent: number | null;
  checklistDisciplineTimely: number;
  checklistDisciplineTotal: number;
  status: string;
};

export const reportMetricLabel: Record<
  keyof Pick<
    KinerjaStaffReportRow,
    | "timelinessPercent"
    | "qualityPercent"
    | "responsivenessPercent"
    | "documentationPercent"
    | "communicationPercent"
    | "creativityPercent"
  >,
  string
> = {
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

/** Keep older callers working without inventing a denominator or conflating discipline with attendance. */
export function getKinerjaAttendanceFields(row: KinerjaStaffReportRow) {
  const available = row.datasetAvailable !== false;
  const total = row.totalDays;
  const onTime = row.onTimeDays ?? Math.max(0, row.presentDays - row.lateDays);
  const absent =
    row.absentDays ??
    (total === undefined ? undefined : Math.max(0, total - row.presentDays));
  const attendanceRate =
    row.attendanceRate ??
    (total === undefined
      ? undefined
      : total > 0
        ? Math.round((row.presentDays / total) * 100)
        : 0);
  const count = (value: number | undefined) =>
    available && value !== undefined ? String(value) : "—";
  return {
    totalDays: count(total),
    presentDays: count(row.presentDays),
    onTimeDays: count(onTime),
    lateDays: count(row.lateDays),
    absentDays:
      row.attendanceMatched === false ? "Belum terpetakan" : count(absent),
    incompleteDays: count(row.incompleteDays),
    attendancePercent: available
      ? attendanceRate === undefined
        ? (row.attendancePercent ?? "—")
        : `${attendanceRate}%`
      : "Belum ada data",
    disciplinePercent: available
      ? row.disciplineRate === undefined
        ? row.attendance
        : `${row.disciplineRate}%`
      : "Belum ada data",
    sourceNote:
      available && row.attendanceMatched === false
        ? ATTENDANCE_UNMAPPED_DESCRIPTION
        : available
          ? "Terpetakan"
          : "Dataset belum tersedia",
    attendanceRate: available ? attendanceRate : undefined,
    disciplineRate: available
      ? (row.disciplineRate ?? Number.parseFloat(row.attendance))
      : undefined,
  };
}

function buildAttendanceTableCells(row: KinerjaStaffReportRow) {
  const fields = getKinerjaAttendanceFields(row);
  return [
    fields.totalDays,
    fields.presentDays,
    fields.onTimeDays,
    fields.lateDays,
    fields.absentDays,
    fields.attendancePercent,
    fields.disciplinePercent,
  ]
    .map(value => `<td>${escapeHtml(value)}</td>`)
    .join("");
}

const attendanceTableHeaders =
  "<th>Total hari kerja (Senin–Jumat)</th><th>Total hadir (termasuk terlambat)</th><th>Tepat waktu</th><th>Terlambat (hari)</th><th>Tidak hadir</th><th>Kehadiran %</th><th>Disiplin hadir %</th>";

export type KinerjaStaffTaskReportItem = {
  title: string;
  status: string;
  dueDate?: string | null;
  completedAt?: string | Date | null;
  kpiScore?: string | null;
  reviewNotes?: string | null;
  revisionCount?: number | null;
  isDelayedForOther?: number | boolean | null;
};

const individualMetricKeys = [
  "timelinessPercent",
  "qualityPercent",
  "responsivenessPercent",
  "documentationPercent",
  "communicationPercent",
  "creativityPercent",
] as const;

function formatReportDate(value: unknown) {
  if (!value) return "—";
  const parsed = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function buildIndividualKinerjaStaffPrintHtml(
  row: KinerjaStaffReportRow,
  tasks: KinerjaStaffTaskReportItem[],
  period: string,
  generatedAt: string
) {
  const attendance = getKinerjaAttendanceFields(row);
  const metrics = [
    ...(attendance.attendanceRate === undefined
      ? []
      : [["Kehadiran", attendance.attendanceRate]]),
    ...(attendance.disciplineRate === undefined ||
    !Number.isFinite(attendance.disciplineRate)
      ? []
      : [["Disiplin hadir", attendance.disciplineRate]]),
    ["Disiplin Checklist Acara", row.checklistDisciplinePercent ?? 0],
    ...individualMetricKeys.map(
      key => [reportMetricLabel[key], row[key] ?? 0] as const
    ),
  ] as Array<readonly [string, number]>;
  const average = row.kpiPercent ?? 0;
  const reviewItems = tasks.filter(
    task =>
      task.isDelayedForOther !== 1 &&
      task.isDelayedForOther !== true &&
      task.status !== "Tertunda" &&
      (task.reviewNotes?.trim() ||
        task.revisionCount ||
        task.status !== "Selesai" ||
        task.kpiScore === "0/5")
  );
  const metricBars = metrics
    .map(
      ([label, value]) =>
        `<div class="metric"><div class="metric-label"><span>${escapeHtml(label)}</span><strong>${value}%</strong></div><div class="track"><div class="fill" style="width:${Math.max(0, Math.min(100, value))}%"></div></div></div>`
    )
    .join("");
  const taskRows = (
    reviewItems.length
      ? reviewItems
      : tasks.filter(
          task =>
            task.isDelayedForOther !== 1 && task.isDelayedForOther !== true
        )
  )
    .map(
      task =>
        `<tr><td><strong>${escapeHtml(task.title)}</strong><br><span class="muted">${escapeHtml(task.status)}</span></td><td>${escapeHtml(formatReportDate(task.dueDate))}</td><td>${escapeHtml(formatReportDate(task.completedAt))}</td><td>${escapeHtml(task.kpiScore || "Belum Dinilai")}</td><td>${escapeHtml(task.reviewNotes || (task.revisionCount ? `Dikembalikan ${task.revisionCount} kali untuk revisi.` : task.status !== "Selesai" ? "Pekerjaan belum diselesaikan atau belum direview." : "Tidak ada catatan."))}</td></tr>`
    )
    .join("");
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>KPI ${escapeHtml(row.name)} - Puri Intergen Church Work Force</title><style>*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172033;margin:0;padding:28px;background:#f4f7fb}h1,h2,h3,p{margin:0}.page{max-width:1050px;margin:auto}.header{display:flex;justify-content:space-between;gap:20px;align-items:flex-start;background:#17233d;color:white;padding:24px 28px;border-radius:16px 16px 4px 4px;border-top:7px solid #f97316}.eyebrow{font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#fdba74;margin-bottom:8px}.header h1{font-size:26px;margin-bottom:6px}.header p{font-size:12px;color:#dbeafe}.meta{text-align:right;font-size:11px;line-height:1.8;color:#dbeafe}.grid{display:grid;grid-template-columns:1.1fr 1.9fr;gap:16px;margin-top:16px}.card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:18px;box-shadow:0 3px 12px rgba(15,23,42,.05)}.card h2{font-size:14px;color:#17233d;margin-bottom:14px}.score-wrap{display:flex;align-items:center;gap:20px}.donut{width:128px;height:128px;border-radius:50%;background:conic-gradient(#0f766e ${average}%,#e2e8f0 0);display:grid;place-items:center;flex:none}.donut:after{content:"";width:88px;height:88px;border-radius:50%;background:#fff}.score{margin-left:-108px;width:88px;text-align:center;z-index:1;font-size:25px;font-weight:700;color:#17233d}.score small{display:block;font-size:9px;font-weight:400;color:#64748b}.summary{font-size:12px;line-height:1.8;color:#475569}.metric{margin:10px 0}.metric-label{display:flex;justify-content:space-between;font-size:11px;margin-bottom:5px}.metric-label strong{color:#0f766e}.track{height:9px;border-radius:8px;background:#e2e8f0;overflow:hidden}.fill{height:100%;border-radius:8px;background:linear-gradient(90deg,#0f766e,#f97316)}.stat-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:16px}.stat{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:12px}.stat strong{display:block;font-size:20px;color:#17233d}.stat span{font-size:10px;color:#64748b}.wide{grid-column:1/-1}table{width:100%;border-collapse:collapse;font-size:10px}th{text-align:left;background:#fff7ed;color:#9a3412;padding:9px;border:1px solid #fed7aa}td{padding:9px;border:1px solid #e2e8f0;vertical-align:top}tr:nth-child(even){background:#f8fafc}.muted{font-size:9px;color:#64748b}.note{padding:12px;border-left:4px solid #f97316;background:#fff7ed;color:#7c2d12;font-size:11px;line-height:1.6}.footer{margin-top:16px;color:#64748b;font-size:9px}@media print{body{padding:8px;background:#fff}.card{box-shadow:none}.header{break-inside:avoid}.wide{break-inside:auto}}@media(max-width:700px){.grid{grid-template-columns:1fr}.stat-grid{grid-template-columns:repeat(2,1fr)}.header{flex-direction:column}.meta{text-align:left}}</style></head><body><main class="page"><header class="header"><div><div class="eyebrow">Puri Intergen Church Work Force</div><h1>Laporan KPI Staff</h1><p>${escapeHtml(row.name)} · ${escapeHtml(row.role)}</p></div><div class="meta"><div><strong>Periode:</strong> ${escapeHtml(period)}</div><div><strong>Dicetak:</strong> ${escapeHtml(generatedAt)}</div></div></header><section class="stat-grid"><div class="stat"><strong>${attendance.totalDays}</strong><span>Total hari kerja (Senin–Jumat)</span></div><div class="stat"><strong>${attendance.presentDays}</strong><span>Total hadir (termasuk terlambat)</span></div><div class="stat"><strong>${attendance.onTimeDays}</strong><span>Tepat waktu</span></div><div class="stat"><strong>${attendance.lateDays}</strong><span>Terlambat (hari)</span></div><div class="stat"><strong>${attendance.absentDays}</strong><span>Tidak hadir</span></div><div class="stat"><strong>${escapeHtml(attendance.attendancePercent)}</strong><span>Kehadiran %</span></div><div class="stat"><strong>${escapeHtml(attendance.disciplinePercent)}</strong><span>Disiplin hadir %</span></div><div class="stat"><strong>${row.completedTasks}/${row.totalTasks}</strong><span>Tugas selesai</span></div><div class="stat"><strong>${row.reviewedTasks}</strong><span>Tugas direview</span></div></section><section class="grid"><div class="card"><h2>Ringkasan KPI</h2><div class="score-wrap"><div class="donut"></div><div class="score">${average}%<small>Skor KPI</small></div><div class="summary"><strong>Status:</strong> ${escapeHtml(row.status)}<br><strong>Kehadiran:</strong> ${escapeHtml(attendance.attendancePercent)}<br><strong>Disiplin hadir:</strong> ${escapeHtml(attendance.disciplinePercent)}<br><strong>Tugas Tertunda:</strong> tidak dihitung</div></div></div><div class="card"><h2>Grafik Indikator Kinerja</h2>${metricBars}</div><div class="card wide"><h2>Review Pekerjaan yang Perlu Perhatian</h2>${reviewItems.length ? `<div class="note">Bagian ini menampilkan pekerjaan yang belum selesai, belum dinilai, pernah dikembalikan, atau memiliki catatan review dari atasan. Tugas Tertunda dikeluarkan dari penilaian.</div><div style="height:12px"></div>` : ""}<table><thead><tr><th>Pekerjaan &amp; Status</th><th>Deadline</th><th>Selesai Aktual</th><th>Poin</th><th>Catatan / Review Atasan</th></tr></thead><tbody>${taskRows || `<tr><td colspan="5">Tidak ada pekerjaan yang memerlukan catatan tambahan.</td></tr>`}</tbody></table></div><div class="card wide"><h2>Penjelasan Penilaian</h2>${row.attendanceMatched === false ? `<p class="note">${escapeHtml(ATTENDANCE_UNMAPPED_DESCRIPTION)}</p>` : ""}<p class="summary">${escapeHtml(ATTENDANCE_FORMULA_DESCRIPTION)}</p><p class="summary">Ketepatan Waktu, Kualitas Hasil Kerja, Responsivitas, dan Dokumentasi dihitung dari data tugas yang telah diselesaikan dan direview. Komunikasi dan Kreativitas mengikuti penilaian atasan. Tugas yang belum direview tetap ditampilkan sebagai “Belum Dinilai” dan tidak menaikkan skor KPI. Tugas berstatus Tertunda karena pihak lain tidak masuk perhitungan.</p></div><div class="footer">Laporan ini dibuat otomatis oleh sistem. Nilai dapat berubah setelah atasan menyelesaikan review pekerjaan.</div></main></body></html>`;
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

export function buildKinerjaStaffCsv(
  rows: KinerjaStaffReportRow[],
  period: string
) {
  const headers = [
    "Nama Staff",
    "Jabatan/Divisi",
    "Periode",
    "Total hari kerja (Senin–Jumat)",
    "Total hadir (termasuk terlambat)",
    "Tepat waktu",
    "Terlambat (hari)",
    "Tidak hadir",
    "Catatan perlu diperhatikan",
    "Kehadiran %",
    "Disiplin hadir %",
    "Status pemetaan absensi",
    "Disiplin Checklist Acara",
    "Checklist Tepat Waktu",
    "Total Checklist Dinilai",
    "Tugas Selesai",
    "Total Tugas",
    "Tugas Dinilai",
    "KPI",
    ...Object.values(reportMetricLabel),
    "Status Kinerja",
  ];
  const body = rows.map(row => [
    row.name,
    row.role,
    period,
    getKinerjaAttendanceFields(row).totalDays,
    getKinerjaAttendanceFields(row).presentDays,
    getKinerjaAttendanceFields(row).onTimeDays,
    getKinerjaAttendanceFields(row).lateDays,
    getKinerjaAttendanceFields(row).absentDays,
    getKinerjaAttendanceFields(row).incompleteDays,
    getKinerjaAttendanceFields(row).attendancePercent,
    getKinerjaAttendanceFields(row).disciplinePercent,
    getKinerjaAttendanceFields(row).sourceNote,
    formatReportPercent(row.checklistDisciplinePercent),
    row.checklistDisciplineTimely,
    row.checklistDisciplineTotal,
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
  return [headers, ...body]
    .map(line => line.map(escapeReportCsvCell).join(","))
    .join("\n");
}

export function buildKinerjaStaffPrintHtml(
  rows: KinerjaStaffReportRow[],
  period: string,
  generatedAt: string,
  tasksByStaff?: Record<string, KinerjaStaffTaskReportItem[]>
) {
  const totalStaff = rows.length;
  const avgKpi =
    totalStaff > 0
      ? Math.round(
          rows.reduce((acc, r) => acc + (r.kpiPercent ?? 0), 0) / totalStaff
        )
      : 0;
  const totalCompleted = rows.reduce((acc, r) => acc + r.completedTasks, 0);
  const totalTasks = rows.reduce((acc, r) => acc + r.totalTasks, 0);

  const metricHeaders = Object.values(reportMetricLabel)
    .map(label => `<th>${escapeHtml(label)}</th>`)
    .join("");
  const tableRows = rows
    .map(
      row =>
        `<tr><td><strong>${escapeHtml(row.name)}</strong><br><span class="muted">${escapeHtml(row.role)}</span>${row.attendanceMatched === false ? `<br><span class="muted">${escapeHtml(ATTENDANCE_UNMAPPED_DESCRIPTION)}</span>` : ""}</td>${buildAttendanceTableCells(row)}<td>${escapeHtml(formatReportPercent(row.checklistDisciplinePercent))}<br><span class="muted">${row.checklistDisciplineTimely}/${row.checklistDisciplineTotal} tepat waktu</span></td><td>${row.completedTasks}/${row.totalTasks}</td><td><strong>${escapeHtml(formatReportPercent(row.kpiPercent))}</strong></td>${[row.timelinessPercent, row.qualityPercent, row.responsivenessPercent, row.documentationPercent, row.communicationPercent, row.creativityPercent].map(value => `<td>${escapeHtml(formatReportPercent(value))}</td>`).join("")}<td><span class="status">${escapeHtml(row.status)}</span></td></tr>`
    )
    .join("");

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

  const visualBars = rows
    .map(row => {
      const kpi = row.kpiPercent ?? 0;
      const color = kpi >= 85 ? "#059669" : kpi >= 70 ? "#d97706" : "#dc2626";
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
    })
    .join("");

  const taskSections = tasksByStaff
    ? rows
        .map(row => {
          const tasks = tasksByStaff[row.name] ?? [];
          const taskRows = tasks
            .map(
              task =>
                `<tr><td><strong>${escapeHtml(task.title)}</strong><br><span class="muted">${escapeHtml(task.status)}</span></td><td>${escapeHtml(formatReportDate(task.dueDate))}</td><td>${escapeHtml(formatReportDate(task.completedAt))}</td><td>${escapeHtml(task.kpiScore || "Belum Dinilai")}</td><td>${escapeHtml(task.reviewNotes || (task.revisionCount ? `Dikembalikan ${task.revisionCount} kali untuk revisi.` : task.status !== "Selesai" ? "Pekerjaan belum diselesaikan atau belum direview." : "Tidak ada catatan."))}</td></tr>`
            )
            .join("");
          return `<div class="card"><h3 style="margin:0 0 6px;font-size:14px;color:#17233d;">${escapeHtml(row.name)} · Semua Tugas (${tasks.length})</h3><p style="margin:0 0 12px;">Seluruh tugas yang masuk dalam periode laporan, termasuk status dan nilai review.</p><table><thead><tr><th>Pekerjaan &amp; Status</th><th>Deadline</th><th>Selesai Aktual</th><th>Poin</th><th>Catatan / Review Atasan</th></tr></thead><tbody>${taskRows || `<tr><td colspan="5">Tidak ada tugas dalam periode yang dipilih.</td></tr>`}</tbody></table></div>`;
        })
        .join("")
    : "";

  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Kinerja Staff Dashboard - Puri Intergen Church Work Force</title><style>body{font-family:Arial,sans-serif;color:#172033;padding:28px;background:#f8fafc}h1{margin:0 0 4px;color:#0f172a;font-size:22px}p{margin:4px 0;color:#64748b;font-size:12px}.meta{display:flex;justify-content:space-between;border-bottom:2px solid #d97706;padding-bottom:16px;margin-bottom:20px;background:#fff;padding:16px;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.05)}.card{background:#fff;padding:16px;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.05);margin-bottom:20px}table{border-collapse:collapse;width:100%;font-size:10px;background:#fff}th{background:#fff7df;color:#7c4a03;text-align:left;padding:8px;border:1px solid #ead9b0}td{padding:8px;border:1px solid #e2e8f0;vertical-align:top}tr:nth-child(even){background:#fffdf7}.muted{color:#64748b;font-size:9px}.status{display:inline-block;padding:3px 6px;border-radius:10px;background:#fef3c7;color:#92400e;font-weight:600}.footer{margin-top:18px;font-size:10px;color:#94a3b8}@media print{body{padding:10px;background:#fff}thead{display:table-header-group}.card{box-shadow:none;border:1px solid #e2e8f0}}</style></head><body><div class="meta"><div><h1>Puri Intergen Church Work Force</h1><p>Dashboard Laporan Kinerja Staff &amp; Analitik Operasional</p></div><div style="text-align:right;"><p><strong>Periode:</strong> ${escapeHtml(period)}</p><p><strong>Dicetak:</strong> ${escapeHtml(generatedAt)}</p></div></div>${summaryCards}<div class="card"><h3 style="margin:0 0 12px;font-size:14px;color:#17233d;">Grafik Perbandingan Kinerja Staff (KPI %)</h3><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;">${visualBars}</div></div><div class="card"><h3 style="margin:0 0 12px;font-size:14px;color:#17233d;">Tabel Rincian Kinerja &amp; Indikator Staff</h3><p>${escapeHtml(ATTENDANCE_FORMULA_DESCRIPTION)}</p><table><thead><tr><th>Staff</th>${attendanceTableHeaders}<th>Disiplin Checklist</th><th>Tugas Selesai</th><th>KPI</th>${metricHeaders}<th>Status</th></tr></thead><tbody>${tableRows || `<tr><td colspan="${12 + Object.keys(reportMetricLabel).length}">Belum ada data kinerja staff.</td></tr>`}</tbody></table></div>${taskSections}<div class="footer">Catatan: Laporan ini dihasilkan otomatis oleh sistem Puri Intergen Church Work Force. Disiplin Checklist Acara adalah indikator terpisah: jumlah penugasan checklist yang dikirim sebelum batas 30 menit dibandingkan seluruh penugasan yang batasnya telah lewat. KPI tetap dihitung dari 6 indikator utama. Tugas berstatus Tertunda tidak masuk penilaian.</div></body></html>`;
}
