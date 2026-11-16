import { describe, expect, it } from "vitest";
import { AttendanceProcessor } from "./attendance_processor";
import { matchAttendanceName, normalizeAttendanceName } from "./attendanceNameMatcher";

const directory = [
  { personId: "EMP-ERWIN", personName: "Erwin Andrew" },
  { personId: "EMP-FLORENCE", personName: "Florence Abigail" },
  { personId: "EMP-ZAKARIA", personName: "Zakaria Immanuel" },
];

describe("attendance name matcher", () => {
  it("normalizes case, punctuation, whitespace, and accents", () => {
    expect(normalizeAttendanceName("  Érwin   Andrew  ")).toBe("erwin andrew");
  });

  it("accepts exact and reordered names", () => {
    expect(matchAttendanceName("Erwin Andrew", directory)).toMatchObject({
      status: "exact",
      personId: "EMP-ERWIN",
      personName: "Erwin Andrew",
      score: 1,
    });
    expect(matchAttendanceName("Andrew, Erwin", directory)).toMatchObject({
      status: "normalized",
      personId: "EMP-ERWIN",
      personName: "Erwin Andrew",
    });
  });

  it("maps Setiawan/Iwan and Zakaria/Zacharia/Zakarian via explicit alias mapping", () => {
    const dirWithStaff = [
      { personId: "EMP-SETIAWAN", personName: "Setiawan" },
      { personId: "EMP-ZAKARIA", personName: "Zakaria Immanuel" },
    ];
    expect(matchAttendanceName("Iwan", dirWithStaff)).toMatchObject({
      status: "exact",
      personId: "EMP-SETIAWAN",
      personName: "Setiawan",
      score: 1,
    });
    expect(matchAttendanceName("Zacharia", dirWithStaff)).toMatchObject({
      status: "exact",
      personId: "EMP-ZAKARIA",
      personName: "Zakaria Immanuel",
      score: 1,
    });
    expect(matchAttendanceName("Zakarian", dirWithStaff)).toMatchObject({
      status: "exact",
      personId: "EMP-ZAKARIA",
      personName: "Zakaria Immanuel",
      score: 1,
    });
  });

  it("accepts a strong typo match but rejects weak or ambiguous matches", () => {
    expect(matchAttendanceName("Erwin Andew", directory)).toMatchObject({
      status: "similar",
      personName: "Erwin Andrew",
    });
    expect(matchAttendanceName("Florence", [
      { personName: "Florence Abigail" },
      { personName: "Florence Angel" },
    ]).status).toBe("ambiguous");
    expect(matchAttendanceName("Unknown Person", directory).status).toBe("unmatched");
  });

  it("keeps exact Lion S Zacharia identity ahead of the historical Zakaria alias", () => {
    const profiles = [{personName: "Zakaria Immanuel"}, {personName: "Lion S Zacharia"}];
    expect(matchAttendanceName("LION S ZACHARIA", profiles).personName).toBe("Lion S Zacharia");
  });

  it("maps the known Ida alias only to one registered Idawanti profile", () => {
    expect(matchAttendanceName("IDA", [{personName: "Idawanti Grace Purba"}]).personName).toBe("Idawanti Grace Purba");
    expect(matchAttendanceName("IDA", [{personName: "Idawanti Grace Purba"}, {personName: "Idawanti Sari"}]).status).toBe("ambiguous");
    expect(matchAttendanceName("IDA", [{personName: "Ida"}, {personName: "Idawanti Grace Purba"}]).personName).toBe("Ida");
  });
});

describe("AttendanceProcessor staff directory matching", () => {
  it("canonicalizes similar CSV names and reports match diagnostics", () => {
    const csv = `Person ID,Name,Time,Attendance Status\n99,Erwin Andew,2026-07-15 08:00:00,Check-in\n99,Erwin Andew,2026-07-15 17:00:00,Check-out\n100,Unknown Person,2026-07-15 08:30:00,Check-in\n100,Unknown Person,2026-07-15 16:30:00,Check-out\n`;
    const processor = new AttendanceProcessor(csv, "2026-07-15", "2026-07-15", directory);
    expect(processor.get_employees_map()["Erwin Andrew"]).toEqual([
      { date: "15/07/2026", check_in: "08:00", check_out: "17:00" },
    ]);
    expect(processor.get_person_attendance_by_name("Erwin Andrew").attendance).toHaveLength(1);
    expect(processor.get_summary().name_matching).toMatchObject({
      directory_available: true,
      matched_count: 1,
      unmatched_count: 1,
      ambiguous_count: 0,
    });
  });

  it("falls back to a unique employee name when directory diagnostics contain no accepted match", () => {
    const csv = `Person ID,Name,Time,Attendance Status\n99,Erwin Andrew,2026-07-15 08:00:00,Check-in\n99,Erwin Andrew,2026-07-15 17:00:00,Check-out\n`;
    const processor = new AttendanceProcessor(csv, "2026-07-15", "2026-07-15", directory);
    (processor as unknown as { nameMatches: unknown[] }).nameMatches = [];
    expect(processor.get_person_attendance_by_name("Erwin Andrew").attendance).toEqual([
      { date: "15/07/2026", check_in: "08:00", check_out: "17:00" },
    ]);
  });
});
