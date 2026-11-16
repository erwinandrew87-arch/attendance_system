import { describe, expect, it } from "vitest";
import {
  attendancePeriodLabel,
  buildAdminAttendanceView,
  buildAttendanceSummaryCsv,
  buildAttendanceSummaryPrintHtml,
  buildStaffAttendanceView,
  normalizeAttendanceStaffName,
} from "./attendanceDisplay";

const period = { startDate: "2026-08-03", endDate: "2026-08-07" };
const records = [
  { date: "03/08/2026", staff: " ANI ", checkIn: "8:30", checkOut: "17:00" },
  {
    date: "04/08/2026",
    staff: "ani",
    checkIn: "09:00:01",
    checkOut: "17:00:00",
  },
  { date: "04/08/2026", staff: "Ani", checkIn: "10:00", checkOut: "17:30" },
  { date: "05/08/2026", staff: "Ani", checkIn: "-", checkOut: "17:00" },
  { date: "08/08/2026", staff: "Ani", checkIn: "08:00", checkOut: "17:00" },
];

describe("client attendance display", () => {
  it("uses a common inclusive weekday denominator and exact staff matching", () => {
    const result = buildAdminAttendanceView(
      [{ personName: "Ani" }, { personName: "Anita" }, { personName: "Zero" }],
      {
        datasetAvailable: true,
        attendanceRecords: records,
        attendanceOverview: {
          dateRangeStart: "03/08/2026",
          dateRangeEnd: "07/08/2026",
        },
      }
    );
    expect(result.totalWorkdays).toBe(5);
    expect(result.staff.map(row => row.totalDays)).toEqual([5, 5, 5]);
    expect(result.staff[0]).toMatchObject({
      presentDays: 2,
      onTimeDays: 1,
      lateDays: 1,
      absentDays: 3,
      incompleteDays: 1,
      attendancePercent: "40%",
      attendance: "20%",
      attendanceRate: 40,
      disciplineRate: 20,
    });
    expect(result.staff[0].records.map(row => row.status)).toEqual([
      "Hadir",
      "Terlambat",
      "Perlu Diperhatikan",
      "Tidak Hadir",
      "Tidak Hadir",
    ]);
    expect(result.staff[1]).toMatchObject({ presentDays: 0, absentDays: 5 });
    expect(result.staff[2]).toMatchObject({ presentDays: 0, absentDays: 5 });
  });

  it("consumes a complete backend summary rather than counting rows", () => {
    const backendStats = {
      totalDays: 5,
      presentDays: 4,
      onTimeDays: 3,
      lateDays: 1,
      absentDays: 1,
      incompleteDays: 0,
      attendanceRate: 80,
      disciplineRate: 60,
      punctualityRate: 75,
    };
    const result = buildAdminAttendanceView([{ personName: "Ani" }], {
      datasetAvailable: true,
      staffList: [{ name: " ani ", ...backendStats }],
      attendanceOverview: {
        dateRangeStart: "03/08/2026",
        dateRangeEnd: "07/08/2026",
        totalWorkdays: 5,
      },
    });
    expect(result.staff[0]).toMatchObject({
      ...backendStats,
      attendancePercent: "80%",
      attendance: "60%",
    });
  });

  it("never fabricates attendance or absences when the dataset is unavailable", () => {
    const result = buildAdminAttendanceView(
      [{ personName: "Ani" }, { personName: "Zero" }],
      { datasetAvailable: false },
      period
    );
    expect(result.available).toBe(false);
    expect(result.totalWorkdays).toBe(0);
    expect(result.staff[0]).toMatchObject({
      totalDays: 0,
      absentDays: 0,
      presentDays: 0,
      attendance: "Belum ada data",
      attendancePercent: "Belum ada data",
    });
    expect(result.staff[0].records).toEqual([]);
    expect(
      buildStaffAttendanceView({ datasetAvailable: false }, period)
    ).toMatchObject({ totalDays: 0, absentDays: 0, records: [] });
  });

  it("uses requested Kinerja dates instead of the default dataset window", () => {
    const result = buildAdminAttendanceView(
      [{ personName: "Ani" }],
      {
        datasetAvailable: true,
        attendanceRecords: records,
        attendanceOverview: {
          dateRangeStart: "01/08/2026",
          dateRangeEnd: "31/08/2026",
        },
      },
      { startDate: "2026-08-04", endDate: "2026-08-05" }
    );
    expect(result.period).toEqual({
      startDate: "2026-08-04",
      endDate: "2026-08-05",
    });
    expect(result.staff[0]).toMatchObject({
      totalDays: 2,
      presentDays: 1,
      lateDays: 1,
      onTimeDays: 0,
      attendanceRate: 50,
      disciplineRate: 0,
    });
  });

  it("rejects stale backend summary denominators and falls back to shared policy", () => {
    const result = buildAdminAttendanceView(
      [{ personName: "Ani" }],
      {
        datasetAvailable: true,
        attendanceRecords: records,
        staffList: [
          {
            name: "Ani",
            totalDays: 31,
            presentDays: 31,
            onTimeDays: 31,
            lateDays: 0,
            absentDays: 0,
            incompleteDays: 0,
            attendanceRate: 100,
            disciplineRate: 100,
            punctualityRate: 100,
          },
        ],
      },
      period
    );
    expect(result.staff[0]).toMatchObject({ totalDays: 5, presentDays: 2 });
  });

  it("classifies late and checkout-only Staff records without relabeling them", () => {
    const result = buildStaffAttendanceView(
      {
        datasetAvailable: true,
        profileMapped: true,
        attendance: records.map(row => ({
          date: row.date,
          check_in: row.checkIn,
          check_out: row.checkOut,
        })),
      },
      period
    );
    expect(result).toMatchObject({
      totalDays: 5,
      presentDays: 2,
      onTimeDays: 1,
      lateDays: 1,
      absentDays: 3,
      incompleteDays: 1,
      attendanceRate: 40,
      disciplineRate: 20,
    });
    expect(result.records[1].status).toBe("Terlambat");
    expect(result.records[2].status).toBe("Perlu Diperhatikan");
    expect(result.records).toHaveLength(5);
  });

  it("normalizes names safely and labels only actual valid periods", () => {
    expect(normalizeAttendanceStaffName(" Florence   Mareta ")).toBe(
      "florence mareta"
    );
    expect(normalizeAttendanceStaffName("Ani")).not.toBe(
      normalizeAttendanceStaffName("Anita")
    );
    expect(attendancePeriodLabel(period)).toBe("03/08/2026–07/08/2026");
    expect(attendancePeriodLabel({ startDate: "-", endDate: "-" })).toBe(
      "Belum ada data absensi"
    );
  });
});

describe("Admin attendance summary export", () => {
  it("exports exactly the same weekday fields and formulas as the table", () => {
    const view = buildAdminAttendanceView(
      [{ personName: "Ani <script>" }],
      {
        datasetAvailable: true,
        attendanceRecords: records.map(row => ({
          ...row,
          staff: "Ani <script>",
        })),
      },
      period
    );
    const csv = buildAttendanceSummaryCsv(
      view.staff,
      attendancePeriodLabel(view.period)
    );
    const print = buildAttendanceSummaryPrintHtml(
      view.staff,
      attendancePeriodLabel(view.period),
      "now"
    );
    expect(csv).toContain('"5","2","1","1","3","1","40%","20%"');
    expect(csv).toContain("Total hadir (termasuk terlambat)");
    expect(csv).toContain("Disiplin hadir %");
    expect(print).toContain("Ani &lt;script&gt;");
    expect(print).toContain(
      "<td>5</td><td>2</td><td>1</td><td>1</td><td>3</td><td>1</td><td>40%</td><td>20%</td>"
    );
    expect(print).toContain(
      "Disiplin hadir = tepat waktu ÷ total hari kerja × 100%"
    );
    expect(print).toContain("03/08/2026–07/08/2026");
  });
});

it("retains a common denominator while marking unverified attendance mapping", () => {
  const view = buildAdminAttendanceView([{ personName: "Eka" }], {
    datasetAvailable: true,
    staffList: [
      {
        name: "Eka",
        attendanceMatched: false,
        totalDays: 5,
        presentDays: 0,
        onTimeDays: 0,
        lateDays: 0,
        absentDays: 5,
        incompleteDays: 0,
        attendanceRate: 0,
        disciplineRate: 0,
        punctualityRate: 0,
      },
    ],
    attendanceOverview: {
      dateRangeStart: "03/08/2026",
      dateRangeEnd: "07/08/2026",
    },
    attendanceRecords: [
      { date: "03/08/2026", staff: "Eka", checkIn: "-", checkOut: "-" },
    ],
  });
  expect(view.staff[0]).toMatchObject({
    totalDays: 5,
    presentDays: 0,
    attendanceRate: 0,
    attendanceMatched: false,
  });
  const print = buildAttendanceSummaryPrintHtml(
    view.staff,
    attendancePeriodLabel(view.period),
    "now"
  );
  expect(print).toContain("Data absensi belum terpetakan");
  expect(print).toContain("bukan konfirmasi");
  expect(print).toContain("<td>Belum terpetakan</td>");
});
