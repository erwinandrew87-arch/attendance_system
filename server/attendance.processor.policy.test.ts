import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { afterEach, describe, expect, it } from "vitest";
import { AttendanceProcessor } from "./attendance_processor";

const temporaryDirectories: string[] = [];
afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) rmSync(directory, { recursive: true, force: true });
});
async function exportWorkbook(processor: AttendanceProcessor) {
  const directory = mkdtempSync(join(tmpdir(), "attendance-policy-"));
  temporaryDirectories.push(directory);
  const path = join(directory, "report.xlsx");
  await processor.save_excel(path);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(readFileSync(path));
  return { workbook, bytes: readFileSync(path) };
}
async function employeeWorkbook(entries: Array<{ name: string; rows: unknown[][] }>) {
  const workbook = new ExcelJS.Workbook();
  for (const { name, rows } of entries) {
    const sheet = workbook.addWorksheet(name);
    sheet.addRow(["NAMA", name]);
    sheet.addRow(["TANGGAL", "CHECK IN", "CHECK OUT"]);
    for (const row of rows) sheet.addRow(row);
  }
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

const weekCsv = `Name,Time,Attendance Status
Alice,2026-10-15 09:00:00,Check-in
Alice,2026-10-15 17:00:00,Check-out
Alice,2026-10-16 09:00:01,Check-in
Alice,2026-10-16 17:00:02,Check-out
Alice,2026-10-17 08:00:00,Check-in
Alice,2026-10-17 17:00:00,Check-out
Alice,2026-10-19 08:50:00,Check-in
Bob,2026-10-20 08:30:00,Check-in
Bob,2026-10-20 17:00:00,Check-out
`;

describe("AttendanceProcessor weekday policy", () => {
  it("counts 22 common workdays, preserves all 31 daily calendar rows, and excludes weekends from recap", async () => {
    const processor = new AttendanceProcessor(weekCsv, "2026-10-15", "2026-11-14");
    expect(processor.get_summary()).toMatchObject({ total_days: 22, calendar_days: 31 });
    expect(processor.get_employees_map().Alice).toHaveLength(31);
    expect(processor.get_employees_map().Alice[2]).toEqual({ date: "17/10/2026", check_in: "08:00", check_out: "17:00" });
    const { workbook, bytes } = await exportWorkbook(processor);
    expect(workbook.getWorksheet("Alice")?.rowCount).toBe(33);
    const recap = workbook.getWorksheet("Rekap Kehadiran")!;
    expect(recap.getRow(3).values).toEqual([
      , "Alice", 22, 2, 1, 1, 20,
      { formula: "IF(B3=0,0,C3/B3)", result: 2 / 22 },
      { formula: "IF(B3=0,0,D3/B3)", result: 1 / 22 }, 1,
    ]);
    expect(recap.getCell("B4").value).toBe(22);
    expect(recap.getCell("C4").value).toBe(1);
    expect(recap.getCell("G3").numFmt).toBe("0%");
    expect(recap.getCell("H3").numFmt).toBe("0%");
    // Recap never becomes a fictitious employee on a subsequent import.
    const imported = new AttendanceProcessor(bytes);
    expect(imported.get_summary()).toMatchObject({ total_employees: 2, total_days: 22, calendar_days: 31 });
  });

  it("uses the identical denominator for workbook employees with and without pulses", async () => {
    const bytes = await employeeWorkbook([
      { name: "Alice", rows: [["15/10/2026", "08:30", "17:00"], ["14/11/2026", "", ""]] },
      { name: "Eka", rows: [["15/10/2026", "", ""], ["14/11/2026", "", ""]] },
    ]);
    const processor = new AttendanceProcessor(bytes);
    expect(processor.get_summary()).toMatchObject({ total_employees: 2, total_days: 22, calendar_days: 31 });
    expect(processor.get_employees_map().Eka).toHaveLength(31);
    expect(processor.get_employees_map().Eka.every(row => row.check_in === "-" && row.check_out === "-")).toBe(true);
    const { workbook } = await exportWorkbook(processor);
    const recap = workbook.getWorksheet("Rekap Kehadiran")!;
    expect(recap.getCell("B3").value).toBe(22);
    expect(recap.getCell("B4").value).toBe(22);
    expect(recap.getCell("C4").value).toBe(0);
    expect(recap.getCell("F4").value).toBe(22);
    expect(recap.getCell("H4").value).toEqual({ formula: "IF(B4=0,0,D4/B4)" });
  });

  it("can import a valid all-empty daily workbook without fabricating pulses", async () => {
    const bytes = await employeeWorkbook([{ name: "Eka", rows: [["15/10/2026", "", ""], ["14/11/2026", "", ""]] }]);
    const processor = new AttendanceProcessor(bytes);
    expect(processor.get_summary()).toMatchObject({ total_employees: 1, total_days: 22, calendar_days: 31 });
    expect(processor.get_employees_map().Eka[0]).toEqual({ date: "15/10/2026", check_in: "-", check_out: "-" });
  });

  it("preserves full seconds for earliest/latest aggregation, including the 09:00:01 late threshold", async () => {
    const processor = new AttendanceProcessor(`Name,Time,Attendance Status
Alice,2026-10-15 09:00:05,Check-in
Alice,2026-10-15 09:00:01,Check-in
Alice,2026-10-15 18:00:01,Check-out
Alice,2026-10-15 18:00:59,Check-out
`, "2026-10-15", "2026-10-15");
    expect(processor.get_employees_map().Alice).toEqual([{ date: "15/10/2026", check_in: "09:00:01", check_out: "18:00:59" }]);
    const { workbook } = await exportWorkbook(processor);
    expect(workbook.getWorksheet("Alice")?.getRow(3).values).toEqual([, "15/10/2026", "09:00:01", "18:00:59"]);
    expect(workbook.getWorksheet("Rekap Kehadiran")?.getCell("D3").value).toBe(0);
    expect(workbook.getWorksheet("Rekap Kehadiran")?.getCell("E3").value).toBe(1);
  });

  it("retains seconds from numeric Excel time cells even when their visible format omits seconds", async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Alice");
    sheet.addRow(["NAMA", "Alice"]);
    sheet.addRow(["TANGGAL", "CHECK IN", "CHECK OUT"]);
    sheet.addRow([new Date("2026-10-15T00:00:00Z"), (9 * 3600 + 1) / 86400, (17 * 3600 + 59) / 86400]);
    sheet.getCell("A3").numFmt = "mm/dd/yyyy";
    sheet.getCell("B3").numFmt = "hh:mm";
    sheet.getCell("C3").numFmt = "hh:mm";
    const processor = new AttendanceProcessor(Buffer.from(await workbook.xlsx.writeBuffer()));
    expect(processor.get_employees_map().Alice).toEqual([{ date: "15/10/2026", check_in: "09:00:01", check_out: "17:00:59" }]);
  });

  it("preserves the workbook's 1904 Excel date epoch", async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.properties.date1904 = true;
    const sheet = workbook.addWorksheet("Alice");
    sheet.addRow(["TANGGAL", "CHECK IN", "CHECK OUT"]);
    sheet.addRow([new Date("2026-10-15T00:00:00Z"), "08:30", "17:00"]);
    sheet.getCell("A2").numFmt = "dd/mm/yyyy";
    const processor = new AttendanceProcessor(Buffer.from(await workbook.xlsx.writeBuffer()));
    expect(processor.get_employees_map().Alice).toEqual([{ date: "15/10/2026", check_in: "08:30", check_out: "17:00" }]);
  });

  it("does not add workbook employees whose only dates are outside the selected period", async () => {
    const bytes = await employeeWorkbook([
      { name: "Alice", rows: [["15/10/2026", "08:30", "17:00"]] },
      { name: "Bob", rows: [["14/11/2026", "08:30", "17:00"]] },
    ]);
    const processor = new AttendanceProcessor(bytes, "2026-10-15", "2026-10-15");
    expect(processor.get_summary()).toMatchObject({ total_employees: 1, employees_list: ["Alice"], total_days: 1 });
  });

  it("does not drift the common date window in an Asia/Jakarta process timezone", () => {
    const previousTZ = process.env.TZ;
    process.env.TZ = "Asia/Jakarta";
    try {
      const processor = new AttendanceProcessor(weekCsv, "2026-10-15", "2026-10-20");
      expect(processor.get_summary()).toMatchObject({ total_days: 4, calendar_days: 6 });
      expect(processor.get_employees_map().Alice[0].date).toBe("15/10/2026");
      expect(processor.get_employees_map().Alice.at(-1)?.date).toBe("20/10/2026");
    } finally {
      if (previousTZ === undefined) delete process.env.TZ;
      else process.env.TZ = previousTZ;
    }
  });

  it("exports a zero denominator recap for a weekend-only period while retaining the pulses", async () => {
    const processor = new AttendanceProcessor(weekCsv, "2026-10-17", "2026-10-18");
    expect(processor.get_summary()).toMatchObject({ total_days: 0, calendar_days: 2 });
    const { workbook } = await exportWorkbook(processor);
    const recap = workbook.getWorksheet("Rekap Kehadiran")!;
    expect(recap.getCell("B3").value).toBe(0);
    expect(recap.getCell("C3").value).toBe(0);
    expect(recap.getCell("G3").value).toEqual({ formula: "IF(B3=0,0,C3/B3)" });
    expect(workbook.getWorksheet("Alice")?.getCell("B3").value).toBe("08:00");
  });
});

const identityDirectory = [
  { personId: "zakaria", personName: "Zakaria Immanuel" },
  { personId: "lion", personName: "Lion S Zacharia" },
];
const separatePeopleCsv = `Name,Time,Attendance Status
Zakaria Immanuel,2026-10-15 10:00:00,Check-in
Zakaria Immanuel,2026-10-15 18:00:00,Check-out
Lion S Zacharia,2026-10-15 08:31:00,Check-in
Lion S Zacharia,2026-10-15 16:30:00,Check-out
`;
describe("AttendanceProcessor identity safety", () => {
  it("never merges exact Lion S Zacharia and Zakaria Immanuel profiles", () => {
    const processor = new AttendanceProcessor(separatePeopleCsv, undefined, undefined, identityDirectory);
    expect(processor.get_summary().total_employees).toBe(2);
    expect(processor.get_employees_map()["Zakaria Immanuel"][0].check_in).toBe("10:00");
    expect(processor.get_employees_map()["Lion S Zacharia"][0].check_in).toBe("08:31");
    expect(processor.get_person_attendance("lion").attendance[0].check_in).toBe("08:31");
    expect(processor.get_person_attendance_by_name("Lion S Zacharia").attendance[0].check_in).toBe("08:31");
  });

  it("does not remap Lion to Zakaria when only the Zakaria profile exists", () => {
    const processor = new AttendanceProcessor(separatePeopleCsv, undefined, undefined, [identityDirectory[0]]);
    expect(processor.get_employees_map()["Lion S Zacharia"][0].check_in).toBe("08:31");
    expect(processor.get_person_attendance_by_name("Zakaria Immanuel").attendance[0].check_in).toBe("10:00");
  });

  it("leaves a surname-only Zacharia alias ambiguous when both profiles exist", () => {
    const processor = new AttendanceProcessor(`Name,Time,Attendance Status\nZacharia,2026-10-15 08:31:00,Check-in\nZacharia,2026-10-15 16:30:00,Check-out\n`, undefined, undefined, identityDirectory);
    expect(processor.get_summary().name_matching.ambiguous_count).toBe(1);
    expect(processor.get_employees_map().Zacharia[0].check_in).toBe("08:31");
    expect(processor.get_person_attendance("zakaria").attendance).toEqual([]);
    expect(processor.get_person_attendance("lion").attendance).toEqual([]);
  });

  it("does not recover missing Lion attendance from Zakaria through the profile fallback", () => {
    const processor = new AttendanceProcessor(`Name,Time,Attendance Status\nZakaria Immanuel,2026-10-15 10:00:00,Check-in\nZakaria Immanuel,2026-10-15 18:00:00,Check-out\n`, undefined, undefined, identityDirectory);
    expect(processor.get_person_attendance_by_name("Lion S Zacharia").attendance).toEqual([]);
  });
});
