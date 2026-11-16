import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import ExcelJS from "exceljs";
import { afterEach, describe, expect, it } from "vitest";
import { AttendanceProcessor } from "./attendance_processor";

const csv = `Person ID,Name,Department,Time,Attendance Status
1,Alice,Finance,2026-07-01 08:30:00,Check-in
1,Alice,Finance,2026-07-01 12:00:00,Break-In
1,Alice,Finance,2026-07-01 17:30:00,Check-out
1,Alice,Finance,2026-07-02 08:35:00,Check-in
1,Alice,Finance,2026-07-02 17:20:00,Check-out
2,Bob,Operations,2026-07-01 08:45:00,Check-in
2,Bob,Operations,2026-07-01 18:00:00,Check-out
2,Bob,Operations,2026-07-03 09:00:00,Check-in
2,Bob,Operations,2026-07-03 16:00:00,Check-out
`;

const statusAggregationCsv = `Person ID,Name,Department,Time,Attendance Status
9,Rani,Finance,2026-07-15 08:30:00,Check-in
9,Rani,Finance,2026-07-15 09:10:00,Check-in
9,Rani,Finance,2026-07-15 12:00:00,Break-In
9,Rani,Finance,2026-07-15 12:30:00,Break-Out
9,Rani,Finance,2026-07-15 17:00:00,Check-out
9,Rani,Finance,2026-07-15 18:30:00,Check-out
`;

const splitColumnsCsv = `Name,Tanggal,Jam,Attendance Status
Erwin,15/07/2026,08.08,Check-in
Erwin,15/07/2026,12.00,Break-In
Erwin,15/07/2026,17.09,Check-out
Erwin,15/07/2026,18.00,Check-out
`;

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

describe("AttendanceProcessor", () => {
  it("keeps the requested period and generates styled sheets per employee", async () => {
    const processor = new AttendanceProcessor(csv, "2026-07-01", "2026-07-02");
    expect(processor.get_summary()).toMatchObject({
      total_employees: 2,
      date_range_start: "01/07/2026",
      date_range_end: "02/07/2026",
      total_days: 2,
    });

    const directory = mkdtempSync(join(tmpdir(), "attendance-test-"));
    temporaryDirectories.push(directory);
    const outputPath = join(directory, "report.xlsx");
    await processor.save_excel(outputPath);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(readFileSync(outputPath));
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(["Alice", "Bob", "Rekap Kehadiran"]);

    const alice = workbook.getWorksheet("Alice");
    expect(alice).toBeDefined();
    expect(alice?.getRow(1).values).toEqual([, "NAMA", "ALICE", ""]);
    expect(alice?.getRow(2).values).toEqual([, "TANGGAL", "CHECK IN", "CHECK OUT"]);
    expect(alice?.getRow(3).values).toEqual([, "01/07/2026", "08:30", "17:30"]);
    expect(alice?.getCell("A2").fill).toMatchObject({ fgColor: { argb: "FFF4B6C2" } });
    expect(alice?.getCell("A3").border.top?.style).toBe("thin");
    expect(alice?.getCell("A3").border.right?.style).toBe("thin");
  });

  it("uses the earliest Check-in and latest Check-out while ignoring break statuses", async () => {
    const processor = new AttendanceProcessor(statusAggregationCsv, "2026-07-15", "2026-07-15");
    expect(processor.get_employees_map().Rani).toEqual([
      { date: "15/07/2026", check_in: "08:30", check_out: "18:30" },
    ]);

    const directory = mkdtempSync(join(tmpdir(), "attendance-status-test-"));
    temporaryDirectories.push(directory);
    const outputPath = join(directory, "status-report.xlsx");
    await processor.save_excel(outputPath);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(readFileSync(outputPath));
    expect(workbook.getWorksheet("Rani")?.getRow(3).values).toEqual([, "15/07/2026", "08:30", "18:30"]);
  });

  it("supports separate Tanggal and Jam columns with dot-separated time", () => {
    const processor = new AttendanceProcessor(splitColumnsCsv, "2026-07-15", "2026-07-15");
    expect(processor.get_employees_map().Erwin).toEqual([
      { date: "15/07/2026", check_in: "08:08", check_out: "18:00" },
    ]);
  });

  it("rejects a date range with no matching attendance rows", () => {
    expect(() => new AttendanceProcessor(csv, "2026-08-01", "2026-08-02")).toThrow(/Tidak ada data absensi/);
  });

  it("rejects a start date that is later than the end date", () => {
    expect(() => new AttendanceProcessor(csv, "2026-07-03", "2026-07-01")).toThrow(
      /Tanggal mulai \(2026-07-03\) tidak boleh lebih besar dari tanggal akhir \(2026-07-01\)/,
    );
  });

  it("returns attendance for an exact Person ID only", () => {
    const processor = new AttendanceProcessor(csv, "2026-07-01", "2026-07-03");
    const alice = processor.get_person_attendance("1");
    const unknown = processor.get_person_attendance("999");

    expect(alice.personName).toBe("Alice");
    expect(alice.attendance).toHaveLength(3);
    expect(alice.attendance[0]).toMatchObject({ date: "01/07/2026", check_in: "08:30", check_out: "17:30" });
    expect(unknown.personName).toBe("");
    expect(unknown.attendance).toEqual([]);
  });

  it("falls back to a unique staff name when the Person ID is different", () => {
    const processor = new AttendanceProcessor(csv, "2026-07-01", "2026-07-03");
    const alice = processor.get_person_attendance_by_name("  alice  ");

    expect(alice.personName).toBe("Alice");
    expect(alice.attendance[0]).toMatchObject({ date: "01/07/2026", check_in: "08:30", check_out: "17:30" });
  });

  it("supports name fallback when the CSV has no Person ID column", () => {
    const processor = new AttendanceProcessor(
      `Name,Time,Attendance Status\nErwin,2026-07-15 08:08:00,Check-in\nErwin,2026-07-15 17:09:00,Check-out\n`,
      "2026-07-15",
      "2026-07-15",
    );
    expect(processor.get_person_attendance_by_name("Erwin").attendance).toEqual([
      { date: "15/07/2026", check_in: "08:08", check_out: "17:09" },
    ]);
  });
});

const spreadsheetXml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Erwin"><Table>
    <Row><Cell><Data ss:Type="String">Tanggal</Data></Cell><Cell><Data ss:Type="String">Check-in</Data></Cell><Cell><Data ss:Type="String">Check-out</Data></Cell></Row>
    <Row><Cell><Data ss:Type="String">15/08/26</Data></Cell><Cell><Data ss:Type="String">08.34</Data></Cell><Cell><Data ss:Type="String">16.54</Data></Cell></Row>
    <Row><Cell><Data ss:Type="String">16/08/26</Data></Cell><Cell><Data ss:Type="String"></Data></Cell><Cell><Data ss:Type="String">17.10</Data></Cell></Row>
  </Table></Worksheet>
  <Worksheet ss:Name="FLORENCE"><Table>
    <Row><Cell><Data ss:Type="String">Tanggal</Data></Cell><Cell><Data ss:Type="String">Check-in</Data></Cell><Cell><Data ss:Type="String">Check-out</Data></Cell></Row>
    <Row><Cell><Data ss:Type="String">15/08/26</Data></Cell><Cell><Data ss:Type="String">07.17</Data></Cell><Cell><Data ss:Type="String">14.33</Data></Cell></Row>
  </Table></Worksheet>
</Workbook>`;

describe("SpreadsheetML attendance input", () => {
  it("reads one employee per worksheet and preserves earliest/latest attendance output", () => {
    const processor = new AttendanceProcessor(Buffer.from(spreadsheetXml), "2026-08-15", "2026-08-16");

    expect(processor.get_summary()).toMatchObject({
      total_employees: 2,
      date_range_start: "15/08/2026",
      date_range_end: "16/08/2026",
      total_days: 0,
      calendar_days: 2,
    });
    expect(processor.get_employees_map().Erwin).toEqual([
      { date: "15/08/2026", check_in: "08:34", check_out: "16:54" },
      { date: "16/08/2026", check_in: "-", check_out: "17:10" },
    ]);
    expect(processor.get_employees_map().FLORENCE).toEqual([
      { date: "15/08/2026", check_in: "07:17", check_out: "14:33" },
      { date: "16/08/2026", check_in: "-", check_out: "-" },
    ]);
  });
});
