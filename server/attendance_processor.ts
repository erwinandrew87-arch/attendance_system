import ExcelJS from "exceljs";
import XLSX from "xlsx";
import { parse } from "csv-parse/sync";
import {
  matchAttendanceName,
  normalizeAttendanceName,
  type AttendanceNameMatch,
  type AttendanceStaffDirectoryEntry,
} from "./attendanceNameMatcher";
import {
  getAttendanceWorkdays,
  normalizeAttendanceTime,
  summarizeAttendance,
} from "../shared/attendancePolicy";

const thinBorder: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFD7D1C7" } },
  left: { style: "thin", color: { argb: "FFD7D1C7" } },
  bottom: { style: "thin", color: { argb: "FFD7D1C7" } },
  right: { style: "thin", color: { argb: "FFD7D1C7" } },
};

function normalizeEmployeeName(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
}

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
  private staffDirectory: AttendanceStaffDirectoryEntry[];
  private nameMatches: AttendanceNameMatch[] = [];
  private sourceEmployees = new Set<string>();
  private sourceDates = new Set<string>();

  constructor(
    csvContent: string | Buffer,
    startDate?: string,
    endDate?: string,
    staffDirectory: AttendanceStaffDirectoryEntry[] = [],
  ) {
    this.csvContent = csvContent;
    this.startDate = startDate;
    this.endDate = endDate;
    this.staffDirectory = staffDirectory;
    this.parseAndClean();
  }

  private parseSourceRows() {
    const sourceBuffer = typeof this.csvContent === "string" ? Buffer.from(this.csvContent, "utf-8") : this.csvContent;
    const prefix = sourceBuffer.subarray(0, 512).toString("utf-8");
    const isWorkbook = /<Workbook[\s>]/i.test(prefix)
      || sourceBuffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))
      || sourceBuffer.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));

    if (isWorkbook) {
      const workbook = XLSX.read(sourceBuffer, { type: "buffer", cellDates: false, raw: false });
      const rows: Array<Record<string, string>> = [];

      for (const sheetName of workbook.SheetNames) {
        // Generated recap sheets are metadata, never employee attendance input.
        if (/rekap|summary/i.test(sheetName)) continue;
        const worksheet = workbook.Sheets[sheetName];
        const matrix = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "", raw: false }) as unknown[][];
        const rawMatrix = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "", raw: true }) as unknown[][];
        const normalizedMatrix = matrix.map((row) => row.map((cell) => String(cell ?? "").trim()));
        const headerIndex = normalizedMatrix.findIndex((row) => {
          const hasDate = row.some((cell) => /tanggal|date/i.test(cell));
          const hasCheckIn = row.some((cell) => /check[\s_-]*in|clock[\s_-]*in|masuk/i.test(cell));
          const hasCheckOut = row.some((cell) => /check[\s_-]*out|clock[\s_-]*out|keluar/i.test(cell));
          return hasDate && hasCheckIn && hasCheckOut;
        });
        if (headerIndex < 0) continue;

        const header = normalizedMatrix[headerIndex];
        const dateIndex = header.findIndex((cell) => /tanggal|date/i.test(cell));
        const checkInIndex = header.findIndex((cell) => /check[\s_-]*in|clock[\s_-]*in|masuk/i.test(cell));
        const checkOutIndex = header.findIndex((cell) => /check[\s_-]*out|clock[\s_-]*out|keluar/i.test(cell));
        if (dateIndex < 0 || checkInIndex < 0 || checkOutIndex < 0) continue;

        let employeeName = sheetName.trim();
        for (const row of normalizedMatrix.slice(0, headerIndex)) {
          const nameLabelIndex = row.findIndex((cell) => /^nama|name$/i.test(cell));
          if (nameLabelIndex >= 0 && row[nameLabelIndex + 1]) {
            employeeName = row[nameLabelIndex + 1].trim();
            break;
          }
        }
        if (!employeeName) continue;

        for (let rowIndex = headerIndex + 1; rowIndex < normalizedMatrix.length; rowIndex += 1) {
          const row = normalizedMatrix[rowIndex];
          const rawRow = rawMatrix[rowIndex] ?? [];
          const rawDate = rawRow[dateIndex];
          const excelDate = typeof rawDate === "number" ? XLSX.SSF.parse_date_code(rawDate, { date1904: Boolean(workbook.Workbook?.WBProps?.date1904) }) : null;
          const date = excelDate
            ? `${String(excelDate.y).padStart(4, "0")}-${String(excelDate.m).padStart(2, "0")}-${String(excelDate.d).padStart(2, "0")}`
            : row[dateIndex]?.trim() ?? "";
          const clock = (index: number) => {
            const raw = rawRow[index];
            return typeof raw === "number" && raw >= 0 && raw < 1 ? normalizeAttendanceTime(raw) : row[index]?.trim() ?? "";
          };
          const checkIn = clock(checkInIndex);
          const checkOut = clock(checkOutIndex);
          const parsedDate = this.parseAttendanceDateTime(date, "00:00");
          if (!parsedDate) continue;
          if ((!this.startDate || parsedDate.dateStr >= this.startDate) && (!this.endDate || parsedDate.dateStr <= this.endDate)) {
            this.sourceEmployees.add(employeeName);
          }
          this.sourceDates.add(parsedDate.dateStr);
          if (checkIn) rows.push({ Name: employeeName, Tanggal: date, Jam: checkIn, "Attendance Status": "Check-in" });
          if (checkOut) rows.push({ Name: employeeName, Tanggal: date, Jam: checkOut, "Attendance Status": "Check-out" });
        }
      }

      return rows;
    }

    const rawText = sourceBuffer.toString("utf-8");
    return parse(rawText, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
      bom: true,
    }) as Array<Record<string, string>>;
  }

  private parseAndClean() {
    if (this.startDate && this.endDate && this.startDate > this.endDate) {
      throw new Error(`Tanggal mulai (${this.startDate}) tidak boleh lebih besar dari tanggal akhir (${this.endDate})`);
    }

    const records = this.parseSourceRows();
    if (!records.length && !this.sourceDates.size) throw new Error("File absensi kosong atau tidak memiliki data yang dapat dibaca");

    const cleanedRecords = records.map((row) => {
      const cleaned: Record<string, string> = {};
      for (const [key, value] of Object.entries(row)) {
        const cleanKey = key.replace(/^['"\s]+|['"\s]+$/g, "");
        cleaned[cleanKey] = String(value ?? "").replace(/^['"\s]+|['"\s]+$/g, "");
      }
      return cleaned;
    });

    const sample = cleanedRecords[0] ?? { Name: "", Tanggal: "", Jam: "", "Attendance Status": "" };
    const keys = Object.keys(sample);
    const nameKey = keys.find((key) => /name|nama/i.test(key));
    const personIdKey = keys.find((key) => /person\s*id|employee\s*id/i.test(key));
    const dateKey = keys.find((key) => /date|tanggal/i.test(key) && !/datetime|timestamp/i.test(key));
    const clockKey = keys.find((key) => /jam|clock/i.test(key)) ?? (dateKey ? keys.find((key) => /time|waktu/i.test(key)) : undefined);
    const combinedTimeKey = dateKey && clockKey
      ? undefined
      : keys.find((key) => /^(time|waktu|timestamp|datetime)$/i.test(key.replace(/[-_ ]+/g, ""))) ?? keys.find((key) => /time|waktu/i.test(key));
    const statusKey = keys.find((key) => /status/i.test(key));

    if (!nameKey || (!combinedTimeKey && (!dateKey || !clockKey))) {
      throw new Error(`Kolom Nama serta waktu/tanggal absensi tidak ditemukan di CSV. Kolom tersedia: ${keys.join(", ")}`);
    }

    const parsed: AttendanceProcessor["records"] = [];
    let minD = "9999-12-31";
    let maxD = "0000-01-01";

    for (const row of cleanedRecords) {
      const name = row[nameKey]?.trim() ?? "";
      const personId = personIdKey ? (row[personIdKey]?.trim() ?? "") : "";
      const rawDate = row[combinedTimeKey ?? dateKey!]?.trim() ?? "";
      const rawClock = combinedTimeKey ? undefined : row[clockKey!]?.trim() ?? "";
      const status = statusKey ? (row[statusKey]?.trim().toLowerCase() ?? "") : "";
      if (!name || !rawDate) continue;

      const parsedDateTime = this.parseAttendanceDateTime(rawDate, rawClock);
      if (!parsedDateTime) continue;
      const { dateStr, timeStr, fullTime } = parsedDateTime;

      if (dateStr < minD) minD = dateStr;
      if (dateStr > maxD) maxD = dateStr;
      parsed.push({ name, personId, date: dateStr, time: timeStr, fullTime, status });
    }

    if (!parsed.length && !this.sourceDates.size) throw new Error("Tidak ada data absensi valid yang dapat diproses");

    let filtered = parsed;
    if (this.startDate) filtered = filtered.filter((record) => record.date >= this.startDate!);
    if (this.endDate) filtered = filtered.filter((record) => record.date <= this.endDate!);
    const filteredSourceDates = Array.from(this.sourceDates).filter((date) => (!this.startDate || date >= this.startDate) && (!this.endDate || date <= this.endDate));
    if (!filtered.length && !filteredSourceDates.length) {
      throw new Error(`Tidak ada data absensi dalam rentang tanggal ${this.startDate || minD} s/d ${this.endDate || maxD}`);
    }

    const rawNames = Array.from(new Set([...filtered.map((record) => record.name), ...Array.from(this.sourceEmployees)]));
    this.nameMatches = rawNames.map((name) => this.matchSourceEmployeeName(name));
    const canonicalNames = new Map(
      this.nameMatches
        .filter((match) => match.personName && match.status !== "ambiguous" && match.status !== "unmatched")
        .map((match) => [match.csvName, match.personName as string]),
    );
    this.records = filtered.map((record) => ({
      ...record,
      name: canonicalNames.get(record.name) ?? record.name,
    }));
    const periodDates = [...filtered.map((record) => record.date), ...filteredSourceDates].sort();
    this.minDate = this.startDate || periodDates[0];
    this.maxDate = this.endDate || periodDates.at(-1)!;

    const curr = new Date(`${this.minDate}T00:00:00Z`);
    const end = new Date(`${this.maxDate}T00:00:00Z`);
    while (curr <= end) {
      this.dateRange.push(curr.toISOString().slice(0, 10));
      curr.setUTCDate(curr.getUTCDate() + 1);
    }

    this.employees = Array.from(new Set(rawNames.map((name) => canonicalNames.get(name) ?? name))).sort((a, b) => a.localeCompare(b));
  }

  private matchSourceEmployeeName(name: string, directory = this.staffDirectory): AttendanceNameMatch {
    const normalized = normalizeAttendanceName(name);
    const exact = directory.filter((entry) => normalizeAttendanceName(entry.personName) === normalized);
    // Exact identities must precede historical nickname aliases (e.g. Lion S Zacharia).
    if (exact.length) {
      return {
        csvName: name,
        status: exact.length === 1 ? "exact" : "ambiguous",
        ...(exact.length === 1 ? { personName: exact[0].personName, personId: exact[0].personId ?? undefined } : {}),
        score: 1,
        candidates: exact.slice(0, 3).map((entry) => ({ personName: entry.personName, personId: entry.personId ?? undefined, score: 1 })),
      };
    }
    const nameTokens = normalized.split(" ");
    const familyAlias = (token: string) => /^(zakari|zachari)/.test(token);
    const identityTokens = nameTokens.filter((token) => token.length > 1 && !familyAlias(token));
    if (nameTokens.some(familyAlias) && !identityTokens.length) {
      const aliasCandidates = directory.filter((entry) => normalizeAttendanceName(entry.personName).split(" ").some(familyAlias));
      if (aliasCandidates.length > 1) {
        return {
          csvName: name, status: "ambiguous", score: 1,
          candidates: aliasCandidates.slice(0, 3).map((entry) => ({ personName: entry.personName, personId: entry.personId ?? undefined, score: 1 })),
        };
      }
    }
    if (nameTokens.some(familyAlias) && identityTokens.length) {
      // A surname alias cannot erase the other identity tokens and merge two people.
      const safeDirectory = directory.filter((entry) => {
        const tokens = normalizeAttendanceName(entry.personName).split(" ");
        return identityTokens.some((token) => tokens.includes(token));
      });
      return matchAttendanceName(name, safeDirectory);
    }
    return matchAttendanceName(name, directory);
  }

  private parseAttendanceDateTime(rawDateValue: string, rawClockValue?: string) {
    const source = `${rawDateValue.trim()}${rawClockValue ? ` ${rawClockValue.trim()}` : ""}`;
    const isoDate = source.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    const dmyDate = source.match(/^(\d{1,2})[\\/. -](\d{1,2})[\\/. -](\d{4}|\d{2})/);
    let year = 0;
    let month = 0;
    let day = 0;

    if (isoDate) {
      year = Number(isoDate[1]);
      month = Number(isoDate[2]);
      day = Number(isoDate[3]);
    } else if (dmyDate) {
      day = Number(dmyDate[1]);
      month = Number(dmyDate[2]);
      year = Number(dmyDate[3]);
      if (year < 100) year += 2000;
    } else {
      return null;
    }

    const timeMatch = source.match(/(?:T| |^)(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?\s*(?:AM|PM)?)(?=$|\s|Z|[+-])/i);
    if (!timeMatch) return null;
    const clock = normalizeAttendanceTime(timeMatch[1]);
    if (clock === "-" || month < 1 || month > 12 || day < 1 || day > 31) return null;

    const dateStr = `${year.toString().padStart(4, "0")}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
    // Preserve sub-minute precision, while keeping the existing HH:mm output for :00.
    const timeStr = clock.endsWith(":00") ? clock.slice(0, 5) : clock;
    const fullTime = new Date(`${dateStr}T${clock}Z`);
    if (Number.isNaN(fullTime.getTime()) || fullTime.getUTCFullYear() !== year || fullTime.getUTCMonth() + 1 !== month || fullTime.getUTCDate() !== day) {
      return null;
    }

    return { dateStr, timeStr, fullTime };
  }

  public get_summary() {
    const matched = this.nameMatches.filter((match) => match.personName && match.status !== "ambiguous" && match.status !== "unmatched");
    const ambiguous = this.nameMatches.filter((match) => match.status === "ambiguous");
    const unmatched = this.nameMatches.filter((match) => match.status === "unmatched");
    return {
      total_employees: this.employees.length,
      date_range_start: this.formatDateID(this.minDate),
      date_range_end: this.formatDateID(this.maxDate),
      total_days: getAttendanceWorkdays({ startDate: this.minDate, endDate: this.maxDate }).length,
      calendar_days: this.dateRange.length,
      employees_list: this.employees,
      name_matching: {
        directory_available: this.staffDirectory.length > 0,
        matched_count: matched.length,
        ambiguous_count: ambiguous.length,
        unmatched_count: unmatched.length,
        matched: matched.map((match) => ({ csvName: match.csvName, personName: match.personName, status: match.status, score: Number(match.score.toFixed(3)) })),
        ambiguous: ambiguous.map((match) => ({ csvName: match.csvName, status: match.status, score: Number(match.score.toFixed(3)), candidates: match.candidates })),
        unmatched: unmatched.map((match) => ({ csvName: match.csvName, status: match.status, score: Number(match.score.toFixed(3)), candidates: match.candidates })),
      },
    };
  }

  public get_person_attendance(personId: string) {
    const directoryEntry = this.staffDirectory.find((entry) => entry.personId === personId);
    const matchedNames = directoryEntry
      ? this.nameMatches.filter((match) => match.personId === personId && match.personName).map((match) => match.personName as string)
      : [];
    const names = matchedNames.length
      ? Array.from(new Set(matchedNames))
      : Array.from(new Set(this.records.filter((record) => record.personId === personId).map((record) => record.name)));
    const map = this.get_employees_map();
    return {
      personName: directoryEntry?.personName ?? (names.length === 1 ? names[0] : ""),
      attendance: names.flatMap((name) => map[name] ?? []),
    };
  }

  /**
   * Resolves a staff member from the display name when the CSV does not carry
   * a usable Person ID, or when the HR profile uses a different ID namespace.
   * A relaxed match is only accepted when it produces one unique employee.
   */
  public get_person_attendance_by_name(personName: string) {
    const directoryEntry = this.staffDirectory.find((entry) => normalizeAttendanceName(entry.personName) === normalizeAttendanceName(personName));
    if (directoryEntry) {
      const staffMatch = this.matchSourceEmployeeName(directoryEntry.personName);
      if (staffMatch.status === "ambiguous" || !staffMatch.personName) {
        return { personName: directoryEntry.personName, attendance: [] };
      }
      const map = this.get_employees_map();
      const matchedNames = Array.from(new Set(
        this.nameMatches
          .filter((match) => match.personName === directoryEntry.personName && match.status !== "ambiguous" && match.status !== "unmatched")
          .map((match) => match.personName as string),
      ));
      if (matchedNames.length > 0) {
        return {
          personName: directoryEntry.personName,
          attendance: matchedNames.flatMap((name) => map[name] ?? []),
        };
      }

      // The directory matcher is intentionally conservative. For a staff member's
      // own attendance view, recover only when the profile name maps to one unique
      // CSV employee; never merge multiple possible people.
      const fallbackMatch = this.matchSourceEmployeeName(
        directoryEntry.personName,
        this.employees.map((name) => ({ personId: "", personName: name })),
      );
      if (fallbackMatch.status === "ambiguous" || !fallbackMatch.personName) {
        return { personName: directoryEntry.personName, attendance: [] };
      }
      return {
        personName: directoryEntry.personName,
        attendance: map[fallbackMatch.personName] ?? [],
      };
    }

    const requestedName = normalizeEmployeeName(personName);
    const exactNames = this.employees.filter((name) => normalizeEmployeeName(name) === requestedName);
    const relaxedNames = exactNames.length > 0
      ? exactNames
      : this.employees.filter((name) => {
        const candidateName = normalizeEmployeeName(name);
        return candidateName.includes(requestedName) || requestedName.includes(candidateName);
      });
    const names = relaxedNames.length === 1 ? relaxedNames : [];
    const map = this.get_employees_map();
    return {
      personName: names[0] ?? "",
      attendance: names.flatMap((name) => map[name] ?? []),
    };
  }

  private isCheckInStatus(status: string) {
    return /^check[\s_-]*in$/i.test(status.trim());
  }

  private isCheckOutStatus(status: string) {
    return /^check[\s_-]*out$/i.test(status.trim());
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
          const checkinRows = dayRows.filter((row) => this.isCheckInStatus(row.status));
          const checkoutRows = dayRows.filter((row) => this.isCheckOutStatus(row.status));
          check_in = checkinRows[0]?.time ?? "-";
          check_out = checkoutRows.at(-1)?.time ?? "-";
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
    const usedSheetNames = new Set<string>(["Rekap Kehadiran"]);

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
          const checkinRows = dayRows.filter((row) => this.isCheckInStatus(row.status));
          const checkoutRows = dayRows.filter((row) => this.isCheckOutStatus(row.status));
          checkIn = checkinRows[0]?.time ?? "";
          checkOut = checkoutRows.at(-1)?.time ?? "";
          if (checkIn === checkOut) checkOut = "";
        }

        worksheet.addRow([this.formatDateID(dateStr), checkIn, checkOut]);
      }

      this.styleWorksheet(worksheet);
    }

    this.addWorkdaySummary(workbook);
    await workbook.xlsx.writeFile(outputPath);
  }

  private addWorkdaySummary(workbook: ExcelJS.Workbook) {
    const worksheet = workbook.addWorksheet("Rekap Kehadiran");
    const period = { startDate: this.minDate, endDate: this.maxDate };
    worksheet.columns = [
      { width: 32 }, { width: 19 }, { width: 22 }, { width: 20 }, { width: 16 },
      { width: 18 }, { width: 19 }, { width: 19 }, { width: 22 },
    ];
    worksheet.views = [{ state: "frozen", ySplit: 2 }];
    worksheet.addRow(["REKAP KEHADIRAN", `${this.formatDateID(this.minDate)} s/d ${this.formatDateID(this.maxDate)}`]);
    worksheet.addRow(["NAMA", "HARI KERJA (SEN-JUM)", "HADIR (TERMASUK TELAT)", "TEPAT WAKTU", "TERLAMBAT", "TIDAK HADIR", "KEHADIRAN %", "DISIPLIN %", "ABSENSI TIDAK LENGKAP"]);
    const employeesMap = this.get_employees_map();
    for (const employee of this.employees) {
      const summary = summarizeAttendance(employeesMap[employee], period);
      const row = worksheet.addRow([
        employee, summary.totalDays, summary.presentDays, summary.onTimeDays,
        summary.lateDays, summary.absentDays, null, null, summary.incompleteDays,
      ]);
      // Formula cells include cached results so readers that cannot calculate still see the totals.
      row.getCell(7).value = { formula: `IF(B${row.number}=0,0,C${row.number}/B${row.number})`, result: summary.totalDays ? summary.presentDays / summary.totalDays : 0 };
      row.getCell(8).value = { formula: `IF(B${row.number}=0,0,D${row.number}/B${row.number})`, result: summary.totalDays ? summary.onTimeDays / summary.totalDays : 0 };
      row.getCell(7).numFmt = "0%";
      row.getCell(8).numFmt = "0%";
    }
    this.styleWorksheet(worksheet);
    worksheet.getRow(2).height = 36;
    worksheet.getRow(2).eachCell((cell) => { cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; });
    const notes = [
      "Hari kerja hanya Senin-Jumat dalam periode yang sama untuk semua karyawan; Sabtu-Minggu dikecualikan dari seluruh rekap.",
      "Hadir = tepat waktu + terlambat (check-in dan check-out lengkap). Tepat waktu: check-in <= 09:00:00; terlambat: > 09:00:00.",
      "Kehadiran % = hadir / hari kerja. Disiplin % = tepat waktu / hari kerja, bukan tepat waktu / hadir.",
      "Tidak hadir = hari kerja - hadir; termasuk absensi tidak lengkap (hanya salah satu check-in/check-out). Detail harian dan akhir pekan tetap tersimpan di tab karyawan.",
    ];
    worksheet.addRow([]);
    for (const note of notes) {
      const row = worksheet.addRow([note]);
      worksheet.mergeCells(row.number, 1, row.number, 9);
      row.height = 30;
      row.getCell(1).font = { italic: true, size: 10, color: { argb: "FF555555" } };
      row.getCell(1).alignment = { vertical: "middle", wrapText: true };
    }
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
