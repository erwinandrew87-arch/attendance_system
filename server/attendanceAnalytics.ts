import ExcelJS from 'exceljs';
import { matchAttendanceName, normalizeAttendanceName, type AttendanceStaffDirectoryEntry } from './attendanceNameMatcher';
import {
  displayAttendanceDate, normalizeAttendanceDate, normalizeAttendanceTime,
  resolveAttendancePeriod, summarizeAttendance, type AttendanceInputRow,
} from '../shared/attendancePolicy';

export type NamedAttendanceRow = AttendanceInputRow & { staff: string };

function cellValue(value: any): unknown {
  if (value && typeof value === 'object' && 'result' in value) return value.result;
  if (value && typeof value === 'object' && 'text' in value) return value.text;
  if (value && typeof value === 'object' && Array.isArray(value.richText)) return value.richText.map((x: any) => x.text).join('');
  return value;
}

/** Read generated report sheets without confusing recap rows with employee data. */
export function attendanceRowsFromWorkbook(workbook: ExcelJS.Workbook): NamedAttendanceRow[] {
  const rows: NamedAttendanceRow[] = [];
  for (const sheet of workbook.worksheets) {
    if (/summary|rekap/i.test(sheet.name)) continue;
    const name = String(cellValue(sheet.getCell(1, 2).value) ?? sheet.name).trim() || sheet.name;
    for (let r = 3; r <= sheet.rowCount; r++) {
      const row = sheet.getRow(r);
      const date = normalizeAttendanceDate(cellValue(row.getCell(1).value));
      if (!date) continue;
      rows.push({
        date, staff: name,
        checkIn: normalizeAttendanceTime(cellValue(row.getCell(2).value)),
        checkOut: normalizeAttendanceTime(cellValue(row.getCell(3).value)),
      });
    }
  }
  return rows;
}

/** Accept only unique identity matches. Never use substring-first matching across employees. */
export function attendanceNameMap(rows: NamedAttendanceRow[], directory: AttendanceStaffDirectoryEntry[]) {
  const names = Array.from(new Set(rows.map(row => row.staff.trim()).filter(Boolean)));
  const mapping = new Map<string, string>();
  for (const name of names) {
    // Exact names take precedence over historical aliases (Lion S Zacharia != Zakaria).
    const exact = directory.filter(p => normalizeAttendanceName(p.personName) === normalizeAttendanceName(name));
    if (exact.length === 1) { mapping.set(name, exact[0].personName); continue; }
    if (exact.length > 1) continue;
    const match = matchAttendanceName(name, directory);
    if (match.personName && !['ambiguous', 'unmatched'].includes(match.status)) mapping.set(name, match.personName);
  }
  const sourceDirectory = names.map(personName => ({ personName }));
  for (const profile of directory) {
    if (Array.from(mapping.values()).includes(profile.personName)) continue;
    const reverse = matchAttendanceName(profile.personName, sourceDirectory);
    if (!reverse.personName || ['ambiguous', 'unmatched'].includes(reverse.status) || mapping.has(reverse.personName)) continue;
    // Reverse recovery must also be unique among unmatched registered profiles.
    const contenders = directory.filter(p => !Array.from(mapping.values()).includes(p.personName)).filter(p => {
      const other = matchAttendanceName(p.personName, sourceDirectory);
      return other.personName === reverse.personName && !['ambiguous', 'unmatched'].includes(other.status);
    });
    if (contenders.length === 1) mapping.set(reverse.personName, profile.personName);
  }
  return mapping;
}

export function buildAttendanceAnalytics(
  rows: NamedAttendanceRow[],
  directory: AttendanceStaffDirectoryEntry[],
  startDate?: string,
  endDate?: string,
  datasetAvailable = true,
) {
  const period = resolveAttendancePeriod(rows, startDate, endDate);
  const available = datasetAvailable && Boolean(period.startDate && period.endDate);
  const nameMap = attendanceNameMap(rows, directory);
  const staffList = directory.map(profile => {
    const sourceRows = rows.filter(row => nameMap.get(row.staff.trim()) === profile.personName);
    const stats = summarizeAttendance(available ? sourceRows : [], available ? period : {startDate: '', endDate: ''});
    const {records, ...summary} = stats;
    return {name: profile.personName, ...summary, attendanceMatched: sourceRows.length > 0, datasetAvailable: available};
  });
  const attendanceRecords = available ? directory.flatMap(profile => {
    const sourceRows = rows.filter(row => nameMap.get(row.staff.trim()) === profile.personName);
    return summarizeAttendance(sourceRows, period).records.map(row => ({
      date: row.date, staff: profile.personName, checkIn: row.checkIn, checkOut: row.checkOut, status: row.status,
    }));
  }) : [];
  const performanceAlerts = available ? staffList.filter(staff => staff.totalDays > 0 && staff.disciplineRate < 80) : [];
  return {
    staffList, attendanceRecords, datasetAvailable: available,
    attendanceOverview: {
      totalEmployees: directory.length,
      dateRangeStart: available ? displayAttendanceDate(period.startDate) : '-',
      dateRangeEnd: available ? displayAttendanceDate(period.endDate) : '-',
      totalWorkdays: staffList[0]?.totalDays ?? summarizeAttendance([], available ? period : {startDate: '', endDate: ''}).totalDays,
      datasetAvailable: available,
    },
    performanceAlerts,
  };
}
