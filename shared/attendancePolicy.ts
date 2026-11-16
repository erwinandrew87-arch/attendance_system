export type AttendanceInputRow = {
  date: unknown;
  checkIn?: unknown;
  checkOut?: unknown;
  check_in?: unknown;
  check_out?: unknown;
  in?: unknown;
  out?: unknown;
  status?: string;
};
export type AttendancePeriod = { startDate: string; endDate: string };
export type AttendanceDay = {
  date: string;
  isoDate: string;
  checkIn: string;
  checkOut: string;
  status: 'Hadir' | 'Terlambat' | 'Perlu Diperhatikan' | 'Tidak Hadir';
};

/** Calendar dates are business dates, not instants; use UTC arithmetic to avoid TZ drift. */
export function normalizeAttendanceDate(value: unknown): string {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
  const text = String(value ?? '').trim();
  const iso = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:$|[T\s])/);
  const dmy = text.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})(?:$|\s)/);
  if (!iso && !dmy) return '';
  const year = Number(iso?.[1] ?? dmy?.[3]);
  const month = Number(iso?.[2] ?? dmy?.[2]);
  const day = Number(iso?.[3] ?? dmy?.[1]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() + 1 !== month || date.getUTCDate() !== day) return '';
  return date.toISOString().slice(0, 10);
}
export function displayAttendanceDate(iso: string): string {
  return iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '';
}

/** Normalize clock values before comparison; 09:00:00 is on time, 09:00:01 is late. */
export function normalizeAttendanceTime(value: unknown): string {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '-' : value.toISOString().slice(11, 19);
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value < 1) {
    const seconds = Math.round(value * 86400) % 86400;
    return `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }
  const text = String(value ?? '').trim();
  if (text.startsWith('0.') && Number.isFinite(Number(text))) return normalizeAttendanceTime(Number(text));
  const match = text.match(/^(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return '-';
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = Number(match[3] ?? 0);
  const meridiem = match[4]?.toUpperCase();
  if (meridiem && (hour < 1 || hour > 12)) return '-';
  if (meridiem === 'AM' && hour === 12) hour = 0;
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (hour > 23 || minute > 59 || second > 59) return '-';
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
}
export function isAttendanceWorkday(value: unknown): boolean {
  const iso = normalizeAttendanceDate(value);
  if (!iso) return false;
  const day = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return day >= 1 && day <= 5;
}
export function getAttendanceWorkdays(period: AttendancePeriod): string[] {
  const start = normalizeAttendanceDate(period.startDate);
  const end = normalizeAttendanceDate(period.endDate);
  if (!start || !end || start > end) return [];
  const dates: string[] = [];
  const date = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (date <= last) {
    const day = date.getUTCDay();
    if (day >= 1 && day <= 5) dates.push(date.toISOString().slice(0, 10));
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return dates;
}
/** Resolve ONE common window from the dataset, never from each employee's record count. */
export function resolveAttendancePeriod(rows: Array<{date: unknown}>, startDate?: string, endDate?: string): AttendancePeriod {
  const dates = rows.map(row => normalizeAttendanceDate(row.date)).filter(Boolean).sort();
  return {
    startDate: normalizeAttendanceDate(startDate) || dates[0] || '',
    endDate: normalizeAttendanceDate(endDate) || dates.at(-1) || '',
  };
}
export function attendanceDayStatus(checkIn: unknown, checkOut: unknown): AttendanceDay['status'] {
  const start = normalizeAttendanceTime(checkIn);
  const end = normalizeAttendanceTime(checkOut);
  if (start !== '-' && end !== '-') return start > '09:00:00' ? 'Terlambat' : 'Hadir';
  if (start !== '-' || end !== '-') return 'Perlu Diperhatikan';
  return 'Tidak Hadir';
}
export function summarizeAttendance(rows: AttendanceInputRow[], period: AttendancePeriod) {
  const dates = getAttendanceWorkdays(period);
  const allowed = new Set(dates);
  const clocks = new Map<string, {ins: string[]; outs: string[]}>();
  for (const row of rows) {
    const iso = normalizeAttendanceDate(row.date);
    if (!allowed.has(iso)) continue;
    const pair = clocks.get(iso) ?? {ins: [], outs: []};
    const checkIn = normalizeAttendanceTime(row.checkIn ?? row.check_in ?? row.in);
    const checkOut = normalizeAttendanceTime(row.checkOut ?? row.check_out ?? row.out);
    if (checkIn !== '-') pair.ins.push(checkIn);
    if (checkOut !== '-') pair.outs.push(checkOut);
    clocks.set(iso, pair);
  }
  // One row per weekday: duplicates cannot inflate attendance; missing dates are absent.
  const records: AttendanceDay[] = dates.map(isoDate => {
    const pair = clocks.get(isoDate);
    const checkIn = pair?.ins.sort()[0] ?? '-';
    const checkOut = pair?.outs.sort().at(-1) ?? '-';
    return {date: displayAttendanceDate(isoDate), isoDate, checkIn, checkOut, status: attendanceDayStatus(checkIn, checkOut)};
  });
  const totalDays = dates.length;
  const onTimeDays = records.filter(row => row.status === 'Hadir').length;
  const lateDays = records.filter(row => row.status === 'Terlambat').length;
  const presentDays = onTimeDays + lateDays;
  const incompleteDays = records.filter(row => row.status === 'Perlu Diperhatikan').length;
  const absentDays = totalDays - presentDays;
  const percent = (numerator: number, denominator: number) => denominator > 0 ? Math.round(numerator / denominator * 100) : 0;
  return {
    ...period, totalDays, presentDays, onTimeDays, lateDays, absentDays, incompleteDays,
    attendanceRate: percent(presentDays, totalDays),
    disciplineRate: percent(onTimeDays, totalDays),
    punctualityRate: percent(onTimeDays, presentDays),
    records,
  };
}
