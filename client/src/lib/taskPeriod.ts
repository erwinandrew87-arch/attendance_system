export type PeriodDateInput = string | Date | null | undefined;

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** Normalize date-only or timestamp values without shifting date-only strings by timezone. */
export function normalizePeriodDate(value: PeriodDateInput): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }

  const text = String(value).trim();
  if (!text) return null;
  const dateOnly = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (dateOnly) return `${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}`;

  const displayDate = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (displayDate) return `${displayDate[3]}-${pad(Number(displayDate[2]))}-${pad(Number(displayDate[1]))}`;

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
}

export function isDateInPeriod(value: PeriodDateInput, startDate: string, endDate: string) {
  const normalized = normalizePeriodDate(value);
  return Boolean(normalized && normalized >= startDate && normalized <= endDate);
}

export type PeriodTaskLike = {
  dueDate?: PeriodDateInput;
  deadline?: PeriodDateInput;
  completedAt?: PeriodDateInput;
  finishedAt?: PeriodDateInput;
  createdAt?: PeriodDateInput;
};

/**
 * Completed tasks are dated by completion time. Open tasks use their deadline,
 * then creation time, so a report period remains useful before review is final.
 */
export function getTaskPeriodDate(task: PeriodTaskLike) {
  return normalizePeriodDate(task.completedAt ?? task.finishedAt ?? task.dueDate ?? task.deadline ?? task.createdAt);
}

export function taskMatchesPeriod(task: PeriodTaskLike, startDate: string, endDate: string) {
  return [task.dueDate, task.deadline, task.completedAt, task.finishedAt, task.createdAt].some((value) => isDateInPeriod(value, startDate, endDate));
}

export function completedTaskMatchesPeriod(task: PeriodTaskLike, startDate: string, endDate: string) {
  return isDateInPeriod(getTaskPeriodDate(task), startDate, endDate);
}

export function formatPeriodLabel(startDate: string, endDate: string) {
  const format = (value: string) => {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  };
  return `${format(startDate)} – ${format(endDate)}`;
}

export function attendanceRecordMatchesPeriod(record: { date?: PeriodDateInput }, startDate: string, endDate: string) {
  return isDateInPeriod(record.date, startDate, endDate);
}
