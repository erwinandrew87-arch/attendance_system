import { describe, expect, it } from "vitest";
import { buildIndividualKinerjaStaffPrintHtml, buildKinerjaStaffCsv, buildKinerjaStaffPrintHtml, formatReportPercent, type KinerjaStaffReportRow, type KinerjaStaffTaskReportItem } from "./kinerjaStaffReport";

const rows: KinerjaStaffReportRow[] = [
  {
    name: "Florence & Tim",
    role: "Administrasi",
    attendance: "92%",
    presentDays: 23,
    lateDays: 2,
    completedTasks: 4,
    totalTasks: 5,
    reviewedTasks: 3,
    kpiPercent: 84,
    timelinessPercent: 90,
    qualityPercent: 80,
    responsivenessPercent: 85,
    documentationPercent: 75,
    communicationPercent: 80,
    creativityPercent: null,
    checklistDisciplinePercent: 50,
    checklistDisciplineTimely: 1,
    checklistDisciplineTotal: 2,
    status: "Baik",
  },
];

describe("Kinerja Staff report helpers", () => {
  it("formats unreviewed metrics as Belum Dinilai", () => {
    expect(formatReportPercent(null)).toBe("Belum Dinilai");
    expect(formatReportPercent(80)).toBe("80%");
  });

  it("exports every staff and KPI indicator to CSV", () => {
    const csv = buildKinerjaStaffCsv(rows, "01/08/2026–31/08/2026");
    expect(csv).toContain("Nama Staff");
    expect(csv).toContain("Ketepatan Waktu");
    expect(csv).toContain("Dokumentasi");
    expect(csv).toContain("Disiplin Checklist Acara");
    expect(csv).toContain('"Florence & Tim"');
    expect(csv).toContain('"Belum Dinilai"');
    expect(csv.split("\n")).toHaveLength(2);
  });

  it("creates printable HTML with escaped staff content and the KPI disclaimer", () => {
    const html = buildKinerjaStaffPrintHtml([{ ...rows[0], name: "<Florence>" }], "Agustus 2026", "20/08/2026 12.00");
    expect(html).toContain("&lt;Florence&gt;");
    expect(html).toContain("Laporan Kinerja Staff");
    expect(html).toContain("Tugas berstatus Tertunda tidak masuk penilaian");
    expect(html).toContain("Ketepatan Waktu");
  });
});


describe("Individual KPI staff dashboard report", () => {
  it("renders attendance and all KPI indicators as dashboard content", () => {
    const html = buildIndividualKinerjaStaffPrintHtml({ ...rows[0], name: "Zakaria Immanuel" }, [], "01–31 Agustus 2026", "24/08/2026 10.00");
    expect(html).toContain("Laporan KPI Staff");
    expect(html).toContain("Ketepatan Waktu");
    expect(html).toContain("Kualitas Hasil Kerja");
    expect(html).toContain("Responsivitas");
    expect(html).toContain("Dokumentasi");
    expect(html).toContain("Komunikasi");
    expect(html).toContain("Kreativitas");
    expect(html).toContain("92%");
  });

  it("includes review notes while excluding delayed work", () => {
    const tasks: KinerjaStaffTaskReportItem[] = [
      { title: "Laporan Mingguan", status: "Selesai", dueDate: "2026-08-20", completedAt: "2026-08-19", kpiScore: "2/5", reviewNotes: "Mohon lengkapi lampiran.", revisionCount: 1 },
      { title: "Koordinasi Eksternal", status: "Tertunda", isDelayedForOther: true, reviewNotes: "Menunggu pihak luar." },
    ];
    const html = buildIndividualKinerjaStaffPrintHtml(rows[0], tasks, "01–31 Agustus 2026", "24/08/2026 10.00");
    expect(html).toContain("Mohon lengkapi lampiran.");
    expect(html).toContain("Laporan Mingguan");
    expect(html).not.toContain("Koordinasi Eksternal");
  });
});


  it("includes every selected-period task in the full staff PDF when task details are supplied", () => {
    const html = buildKinerjaStaffPrintHtml(rows, "01–31 Agustus 2026", "24/08/2026 10.00", {
      "Florence & Tim": [
        { title: "Laporan Mingguan", status: "Selesai", dueDate: "2026-08-20", completedAt: "2026-08-19", kpiScore: "4/5", reviewNotes: "Disetujui atasan." },
        { title: "Rapat Koordinasi", status: "Sedang Dikerjakan", dueDate: "2026-08-28", kpiScore: null },
      ],
    });
    expect(html).toContain("Florence &amp; Tim · Semua Tugas (2)");
    expect(html).toContain("Laporan Mingguan");
    expect(html).toContain("Rapat Koordinasi");
    expect(html).toContain("4/5");
  });
