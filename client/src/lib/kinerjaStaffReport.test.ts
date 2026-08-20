import { describe, expect, it } from "vitest";
import { buildKinerjaStaffCsv, buildKinerjaStaffPrintHtml, formatReportPercent, type KinerjaStaffReportRow } from "./kinerjaStaffReport";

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
