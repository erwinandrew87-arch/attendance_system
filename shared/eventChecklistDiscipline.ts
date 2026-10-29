export const EVENT_CHECKLIST_CUTOFF_MINUTES = 30;
export const EVENT_CHECKLIST_CUTOFF_MS = EVENT_CHECKLIST_CUTOFF_MINUTES * 60 * 1000;
export const JAKARTA_TIME_ZONE = "Asia/Jakarta";

export type EventChecklistDisciplineTask = {
  eventAt?: Date | string | null;
  submittedAt?: Date | string | null;
  status?: string | null;
  isDelayedForOther?: number | boolean | null;
  checklistItems?: unknown[] | null;
};

export type ChecklistDisciplineStats = {
  total: number;
  timely: number;
  notTimely: number;
  percent: number | null;
  needsAttention: boolean;
};

function toValidDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseJakartaDateTimeInput(value: string): Date | null {
  const match = String(value ?? "").trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  const [, yearString, monthString, dayString, hourString, minuteString, secondString = "0"] = match;
  const year = Number(yearString);
  const month = Number(monthString);
  const day = Number(dayString);
  const hour = Number(hourString);
  const minute = Number(minuteString);
  const second = Number(secondString);
  const asJakartaWallTime = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (
    asJakartaWallTime.getUTCFullYear() !== year ||
    asJakartaWallTime.getUTCMonth() !== month - 1 ||
    asJakartaWallTime.getUTCDate() !== day ||
    asJakartaWallTime.getUTCHours() !== hour ||
    asJakartaWallTime.getUTCMinutes() !== minute ||
    asJakartaWallTime.getUTCSeconds() !== second
  ) return null;
  // Jakarta is fixed UTC+7 and does not observe daylight saving time.
  return new Date(asJakartaWallTime.getTime() - 7 * 60 * 60 * 1000);
}

export function getJakartaDateTimeLocalInput(value: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    hourCycle: "h23",
  }).formatToParts(value);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((entry) => entry.type === type)?.value ?? "00";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

export function getEventChecklistCutoff(eventAt: Date | string | null | undefined): Date | null {
  const eventDate = toValidDate(eventAt);
  return eventDate ? new Date(eventDate.getTime() - EVENT_CHECKLIST_CUTOFF_MS) : null;
}

export function isEventChecklistTask(task: EventChecklistDisciplineTask): boolean {
  return Boolean(getEventChecklistCutoff(task.eventAt) && (task.checklistItems?.length ?? 0) > 0);
}

export function isEventChecklistSubmissionOpen(task: EventChecklistDisciplineTask, now: Date = new Date()): boolean {
  const cutoff = getEventChecklistCutoff(task.eventAt);
  return !cutoff || now.getTime() < cutoff.getTime();
}

export function formatJakartaEventDateTime(value: Date | string | null | undefined): string {
  const date = toValidDate(value);
  if (!date) return "Belum dijadwalkan";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date) + " WIB";
}

function jakartaDateKey(value: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((entry) => entry.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function getChecklistDisciplineStats<T extends EventChecklistDisciplineTask>(
  tasks: T[],
  options: { now?: Date; startDate?: string; endDate?: string } = {},
): ChecklistDisciplineStats {
  const now = options.now ?? new Date();
  const eligible = tasks.filter((task) => {
    if (!isEventChecklistTask(task)) return false;
    if (task.status === "Tertunda" || task.isDelayedForOther === 1 || task.isDelayedForOther === true) return false;
    const eventAt = toValidDate(task.eventAt);
    const cutoff = getEventChecklistCutoff(task.eventAt);
    if (!eventAt || !cutoff || cutoff.getTime() > now.getTime()) return false;
    const eventDate = jakartaDateKey(eventAt);
    if (options.startDate && eventDate < options.startDate) return false;
    if (options.endDate && eventDate > options.endDate) return false;
    return true;
  });
  const timely = eligible.filter((task) => {
    const submittedAt = toValidDate(task.submittedAt);
    const cutoff = getEventChecklistCutoff(task.eventAt);
    return Boolean(submittedAt && cutoff && submittedAt.getTime() < cutoff.getTime());
  }).length;
  const total = eligible.length;
  const percent = total > 0 ? Math.round((timely / total) * 100) : null;
  return {
    total,
    timely,
    notTimely: total - timely,
    percent,
    needsAttention: percent !== null && percent < 50,
  };
}
