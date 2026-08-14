import ExcelJS from "exceljs";
import { parse } from "csv-parse/sync";

const thinBorder: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFD7D1C7" } },
  left: { style: "thin", color: { argb: "FFD7D1C7" } },
  bottom: { style: "thin", color: { argb: "FFD7D1C7" } },
  right: { style: "thin", color: { argb: "FFD7D1C7" } },
};

export class AttendanceProcessor {
  private csvContent: string | Buffer;
  private startDate?: string;
  private endDate?: string;
  private records: Array<{
    name: string;
    personId: string;
    date: string;
    time: string;
    fullTime: Date;
    status: string;
  }> = [];
  private employees: string[] = [];
  private minDate = "";
  private maxDate = "";
  private dateRange: string[] = [];

  constructor(csvContent: string | Buffer, startDate?: string, endDate?: string) {
    this.csvContent = csvContent;
    this.startDate = startDate;
    this.endDate = endDate;
    this.parseAndClean();
  }

  private parseAndClean() {
    if (this.startDate && this.endDate && this.startDate > this.endDate) {
      throw new Error(`Tanggal mulai (${this.startDate}) tidak boleh lebih besar dari tanggal akhir (${this.endDate})`);
    }

    const rawText = typeof this.csvContent === "string" ? this.csvContent : this.csvContent.toString("utf-8");
    const records = parse(rawText, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
      bom: true,
    }) as Array<Record<string, string>>;

    if (!records.length) throw new Error("File CSV kosong atau tidak memiliki data");

    const cleanedRecords = records.map((row) => {
      const cleaned: Record<string, string> = {};
      for (const [key, value] of Object.entries(row)) {
        const cleanKey = key.replace(/^['"\s]+|['"\s]+$/g, "");
        cleaned[cleanKey] = String(value ?? "").replace(/^['"\s]+|['"\s]+$/g, "");
      }
      return cleaned;
    });

    const sample = cleanedRecords[0];
    const keys = Object.keys(sample);
    const nameKey = keys.find((key) => /name|nama/i.test(key));
    const personIdKey = keys.find((key) => /person\s*id|employee\s*id/i.test(key));
    const timeKey = keys.find((key) => /time|waktu|tanggal/i.test(key));
    const statusKey = keys.find((key) => /status/i.test(key));

    if (!nameKey || !timeKey) {
      throw new Error(`Kolom Nama atau Waktu tidak ditemukan di CSV. Kolom tersedia: ${keys.join(", ")}`);
    }

    const parsed: AttendanceProcessor["records"] = [];
    let minD = "9999-12-31";
    let maxD = "0000-01-01";

    for (const row of cleanedRecords) {
      const name = row[nameKey]?.trim() ?? "";
      const personId = personIdKey ? (row[personIdKey]?.trim() ?? "") : "";
      const rawTime = row[timeKey]?.trim() ?? "";
      const status = statusKey ? (row[statusKey]?.trim().toLowerCase() ?? "") : "";
      if (!name || !rawTime) continue;

      const normalizedTime = rawTime.includes("T") ? rawTime : rawTime.replace(" ", "T");
      const dt = new Date(normalizedTime);
      if (Number.isNaN(dt.getTime())) continue;

      const dateStr = normalizedTime.slice(0, 10);
      const timeMatch = normalizedTime.match(/T(\d{2}:\d{2})/);
      const timeStr = timeMatch?.[1] ?? dt.toISOString().slice(11, 16);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) continue;

      if (dateStr < minD) minD = dateStr;
      if (dateStr > maxD) maxD = dateStr;
      parsed.push({ name, personId, date: dateStr, time: timeStr, fullTime: dt, status });
    }

    if (!parsed.length) throw new Error("Tidak ada data absensi valid yang dapat diproses");

    let filtered = parsed;
    if (this.startDate) filtered = filtered.filter((record) => record.date >= this.startDate!);
    if (this.endDate) filtered = filtered.filter((record) => record.date <= this.endDate!);
    if (!filtered.length) {
      throw new Error(`Tidak ada data absensi dalam rentang tanggal ${this.startDate || minD} s/d ${this.endDate || maxD}`);
    }

    this.records = filtered;
    this.minDate = this.startDate || filtered.reduce((min, record) => (record.date < min ? record.date : min), filtered[0].date);
    this.maxDate = this.endDate || filtered.reduce((max, record) => (record.date > max ? record.date : max), filtered[0].date);

    const curr = new Date(`${this.minDate}T00:00:00`);
    const end = new Date(`${this.maxDate}T00:00:00`);
    while (curr <= end) {
      this.dateRange.push(curr.toISOString().slice(0, 10));
      curr.setUTCDate(curr.getUTCDate() + 1);
    }

    this.employees = Array.from(new Set(filtered.map((record) => record.name))).sort((a, b) => a.localeCompare(b));
  }

  public get_summary() {
    return {
      total_employees: this.employees.length,
      date_range_start: this.formatDateID(this.minDate),
      date_range_end: this.formatDateID(this.maxDate),
      total_days: this.dateRange.length,
      employees_list: this.employees,
    };
  }

  public get_person_attendance(personId: string) {
    const names = Array.from(new Set(this.records.filter((record) => record.personId === personId).map((record) => record.name)));
    const map = this.get_employees_map();
    return {
      personName: names.length === 1 ? names[0] : "",
      attendance: names.flatMap((name) => map[name] ?? []),
    };
  }

  public get_employees_map() {
    const result: Record<string, Array<{ date: string; check_in: string; check_out: string }>> = {};
    for (const employee of this.employees) {
      const employeeRecords = this.records.filter((record) => record.name === employee);
      const days = [];
      for (const dateStr of this.dateRange) {
        const dayRows = employeeRecords
          .filter((record) => record.date === dateStr)
          .sort((a, b) => a.fullTime.getTime() - b.fullTime.getTime());
        let check_in = "-";
        let check_out = "-";

        if (dayRows.length) {
          const checkinRows = dayRows.filter((row) => /check[- ]?in|\bin\b/i.test(row.status));
          const checkoutRows = dayRows.filter((row) => /check[- ]?out|\bout\b/i.test(row.status));
          check_in = (checkinRows[0] ?? dayRows[0]).time;
          check_out = (checkoutRows.at(-1) ?? (dayRows.length > 1 ? dayRows.at(-1) : undefined))?.time ?? "-";
          if (check_in === check_out) check_out = "-";
        }
        days.push({
          date: this.formatDateID(dateStr),
          check_in,
          check_out,
        });
      }
      result[employee] = days;
    }
    return result;
  }

  private formatDateID(dateStr: string) {
    const parts = dateStr.split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
  }

  public async save_excel(outputPath: string) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Sistem Absensi Karyawan";
    workbook.created = new Date();
    const usedSheetNames = new Set<string>();

    for (const employee of this.employees) {
      const worksheet = workbook.addWorksheet(this.uniqueSheetName(employee, usedSheetNames));
      const employeeRecords = this.records.filter((record) => record.name === employee);
      worksheet.columns = [
        { key: "date", width: 16 },
        { key: "checkIn", width: 16 },
        { key: "checkOut", width: 16 },
      ];
      worksheet.views = [{ state: "frozen", ySplit: 2 }];

      worksheet.addRow(["NAMA", employee.toUpperCase(), ""]);
      worksheet.addRow(["TANGGAL", "CHECK IN", "CHECK OUT"]);

      for (const dateStr of this.dateRange) {
        const dayRows = employeeRecords
          .filter((record) => record.date === dateStr)
          .sort((a, b) => a.fullTime.getTime() - b.fullTime.getTime());
        let checkIn = "";
        let checkOut = "";

        if (dayRows.length) {
          const checkinRows = dayRows.filter((row) => /check[- ]?in|\bin\b/i.test(row.status));
          const checkoutRows = dayRows.filter((row) => /check[- ]?out|\bout\b/i.test(row.status));
          checkIn = (checkinRows[0] ?? dayRows[0]).time;
          checkOut = (checkoutRows.at(-1) ?? (dayRows.length > 1 ? dayRows.at(-1) : undefined))?.time ?? "";
          if (checkIn === checkOut) checkOut = "";
        }

        worksheet.addRow([this.formatDateID(dateStr), checkIn, checkOut]);
      }

      this.styleWorksheet(worksheet);
    }

    await workbook.xlsx.writeFile(outputPath);
  }

  private styleWorksheet(worksheet: ExcelJS.Worksheet) {
    const titleRow = worksheet.getRow(1);
    titleRow.height = 24;
    titleRow.eachCell((cell) => {
      cell.border = thinBorder;
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E2A44" } };
    });
    titleRow.getCell(2).alignment = { vertical: "middle", horizontal: "left" };

    const headerRow = worksheet.getRow(2);
    headerRow.height = 22;
    headerRow.eachCell((cell) => {
      cell.border = thinBorder;
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.font = { bold: true, color: { argb: "FF4A2630" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF4B6C2" } };
    });

    for (let rowNumber = 3; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      worksheet.getRow(rowNumber).eachCell((cell) => {
        cell.border = thinBorder;
        cell.alignment = { vertical: "middle", horizontal: "center" };
      });
    }
  }

  private uniqueSheetName(employee: string, usedNames: Set<string>) {
    const base = employee.replace(/[:\\/?*\[\]]/g, "_").trim().slice(0, 31) || "Karyawan";
    let candidate = base;
    let suffix = 2;
    while (usedNames.has(candidate)) {
      const suffixText = `_${suffix}`;
      candidate = `${base.slice(0, 31 - suffixText.length)}${suffixText}`;
      suffix += 1;
    }
    usedNames.add(candidate);
    return candidate;
  }
}
