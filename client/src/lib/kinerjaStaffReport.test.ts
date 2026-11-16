import { describe, expect, it } from "vitest";
import {
  buildIndividualKinerjaStaffPrintHtml,
  buildKinerjaStaffCsv,
  buildKinerjaStaffPrintHtml,
  formatReportPercent,
  type KinerjaStaffReportRow,
  type KinerjaStaffTaskReportItem,
} from "./kinerjaStaffReport";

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
    const html = buildKinerjaStaffPrintHtml(
      [{ ...rows[0], name: "<Florence>" }],
      "Agustus 2026",
      "20/08/2026 12.00"
    );
    expect(html).toContain("&lt;Florence&gt;");
    expect(html).toContain("Laporan Kinerja Staff");
    expect(html).toContain("Tugas berstatus Tertunda tidak masuk penilaian");
    expect(html).toContain("Ketepatan Waktu");
  });
});

describe("Individual KPI staff dashboard report", () => {
  it("renders attendance and all KPI indicators as dashboard content", () => {
    const html = buildIndividualKinerjaStaffPrintHtml(
      { ...rows[0], name: "Zakaria Immanuel" },
      [],
      "01–31 Agustus 2026",
      "24/08/2026 10.00"
    );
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
      {
        title: "Laporan Mingguan",
        status: "Selesai",
        dueDate: "2026-08-20",
        completedAt: "2026-08-19",
        kpiScore: "2/5",
        reviewNotes: "Mohon lengkapi lampiran.",
        revisionCount: 1,
      },
      {
        title: "Koordinasi Eksternal",
        status: "Tertunda",
        isDelayedForOther: true,
        reviewNotes: "Menunggu pihak luar.",
      },
    ];
    const html = buildIndividualKinerjaStaffPrintHtml(
      rows[0],
      tasks,
      "01–31 Agustus 2026",
      "24/08/2026 10.00"
    );
    expect(html).toContain("Mohon lengkapi lampiran.");
    expect(html).toContain("Laporan Mingguan");
    expect(html).not.toContain("Koordinasi Eksternal");
  });
});

it("includes every selected-period task in the full staff PDF when task details are supplied", () => {
  const html = buildKinerjaStaffPrintHtml(
    rows,
    "01–31 Agustus 2026",
    "24/08/2026 10.00",
    {
      "Florence & Tim": [
        {
          title: "Laporan Mingguan",
          status: "Selesai",
          dueDate: "2026-08-20",
          completedAt: "2026-08-19",
          kpiScore: "4/5",
          reviewNotes: "Disetujui atasan.",
        },
        {
          title: "Rapat Koordinasi",
          status: "Sedang Dikerjakan",
          dueDate: "2026-08-28",
          kpiScore: null,
        },
      ],
    }
  );
  expect(html).toContain("Florence &amp; Tim · Semua Tugas (2)");
  expect(html).toContain("Laporan Mingguan");
  expect(html).toContain("Rapat Koordinasi");
  expect(html).toContain("4/5");
});

describe("weekday attendance fields in KPI exports", () => {
  const staff: KinerjaStaffReportRow = {
    ...rows[0],
    attendance: "20%",
    attendancePercent: "40%",
    totalDays: 5,
    presentDays: 2,
    onTimeDays: 1,
    lateDays: 1,
    absentDays: 3,
    incompleteDays: 1,
    attendanceRate: 40,
    disciplineRate: 20,
    datasetAvailable: true,
  };

  it("exports common weekdays, present including late, absent, and both percentages separately", () => {
    const lines = buildKinerjaStaffCsv([staff], "03/08/2026–07/08/2026").split(
      "\n"
    );
    const cells = (line: string) =>
      Array.from(line.matchAll(/"((?:[^"]|"")*)"/g), match =>
        match[1].replace(/""/g, '"')
      );
    const fields = Object.fromEntries(
      cells(lines[0]).map((header, index) => [header, cells(lines[1])[index]])
    );
    expect(fields["Total hari kerja (Senin–Jumat)"]).toBe("5");
    expect(fields["Total hadir (termasuk terlambat)"]).toBe("2");
    expect(fields["Tepat waktu"]).toBe("1");
    expect(fields["Terlambat (hari)"]).toBe("1");
    expect(fields["Tidak hadir"]).toBe("3");
    expect(fields["Catatan perlu diperhatikan"]).toBe("1");
    expect(fields["Kehadiran %"]).toBe("40%");
    expect(fields["Disiplin hadir %"]).toBe("20%");
    expect(cells(lines[0])).toHaveLength(cells(lines[1]).length);
  });

  it("prints the same detailed counts and formulas for individual and all-staff reports", () => {
    const all = buildKinerjaStaffPrintHtml(
      [staff],
      "03/08/2026–07/08/2026",
      "now"
    );
    const individual = buildIndividualKinerjaStaffPrintHtml(
      staff,
      [],
      "03/08/2026–07/08/2026",
      "now"
    );
    for (const html of [all, individual]) {
      expect(html).toContain("Total hadir (termasuk terlambat)");
      expect(html).toContain("Tepat waktu");
      expect(html).toContain("Terlambat (hari)");
      expect(html).toContain("Tidak hadir");
      expect(html).toContain("40%");
      expect(html).toContain("20%");
      expect(html).toContain(
        "Kehadiran = total hadir ÷ total hari kerja × 100%"
      );
      expect(html).toContain(
        "Disiplin hadir = tepat waktu ÷ total hari kerja × 100%"
      );
    }
    expect(all).toContain(
      "<td>5</td><td>2</td><td>1</td><td>1</td><td>3</td><td>40%</td><td>20%</td>"
    );
  });

  it("does not invent counts or percentages for an unavailable dataset", () => {
    const unavailable = { ...staff, datasetAvailable: false };
    const csv = buildKinerjaStaffCsv([unavailable], "03/08/2026–07/08/2026");
    const html = buildIndividualKinerjaStaffPrintHtml(
      unavailable,
      [],
      "03/08/2026–07/08/2026",
      "now"
    );
    expect(csv).toContain("Belum ada data");
    expect(html).toContain("Belum ada data");
    expect(html).not.toContain("<strong>40%</strong>");
    expect(html).not.toContain("<strong>20%</strong>");
  });

  it("keeps older report callers compatible without guessing a 22-day denominator", () => {
    const csv = buildKinerjaStaffCsv(rows, "Agustus 2026");
    expect(csv).toContain('"—"');
    expect(csv).toContain('"92%"');
    expect(csv).not.toContain('"22"');
  });
});

it("carries unmapped attendance caveats to every KPI export without claiming verified absence", () => {
  const unmapped: KinerjaStaffReportRow = {
    ...rows[0],
    attendance: "0%",
    attendanceRate: 0,
    disciplineRate: 0,
    totalDays: 22,
    presentDays: 0,
    onTimeDays: 0,
    lateDays: 0,
    absentDays: 22,
    datasetAvailable: true,
    attendanceMatched: false,
  };
  for (const output of [
    buildKinerjaStaffCsv([unmapped], "15/10/2026–14/11/2026"),
    buildIndividualKinerjaStaffPrintHtml(
      unmapped,
      [],
      "15/10/2026–14/11/2026",
      "now"
    ),
    buildKinerjaStaffPrintHtml([unmapped], "15/10/2026–14/11/2026", "now"),
  ]) {
    expect(output).toContain("Data absensi belum terpetakan");
    expect(output).toContain("bukan konfirmasi");
    expect(output).toContain("Belum terpetakan");
  }
});
