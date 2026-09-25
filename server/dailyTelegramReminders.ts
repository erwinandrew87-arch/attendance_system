import type { BookingRoom, RoomBooking, StaffProfile, Task } from "../drizzle/schema";
import { eq, and, isNull } from "drizzle-orm";

export const DAILY_REMINDER_TIMEZONE = "Asia/Jakarta";

function getDatePart(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  return parts.find((part) => part.type === type)?.value ?? "";
}

export function getJakartaDateString(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DAILY_REMINDER_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  return [getDatePart(parts, "year"), getDatePart(parts, "month"), getDatePart(parts, "day")].join("-");
}

export function getDatePrefix(value: string): string {
  return value.trim().slice(0, 10);
}

export function buildRoomDailyReminderMessage(
  booking: Pick<RoomBooking, "applicantName" | "bookingCode" | "eventDate" | "startTime" | "endTime" | "eventPurpose"> & Partial<Pick<RoomBooking, "eventTitle" | "eventDetails">>,
  roomNames: string,
): string {
  return [
    "🔔 PENGINGAT PEMESANAN RUANGAN HARI INI",
    "",
    `Halo ${booking.applicantName},`,
    "Ini adalah pengingat bahwa pemesanan ruangan Anda berlangsung hari ini.",
    "",
    `Kode Booking: ${booking.bookingCode}`,
    `Ruangan: ${roomNames || "Ruangan Gereja"}`,
    `Tanggal: ${booking.eventDate}`,
    `Waktu: ${booking.startTime} - ${booking.endTime}`,
    `Kegiatan: ${booking.eventTitle || booking.eventPurpose}`,
    ...(booking.eventDetails ? [`Detail keperluan: ${booking.eventDetails}`] : []),
    "",
    "Mohon hadir tepat waktu. Tuhan memberkati!",
  ].join("\n");
}

export function buildTaskDeadlineReminderMessage(
  task: Pick<Task, "staffName" | "title" | "dueDate" | "priority" | "status">,
): string {
  return [
    "🔔 PENGINGAT DEADLINE TUGAS HARI INI",
    "",
    `Halo ${task.staffName},`,
    "Tugas berikut memiliki estimasi selesai pada hari ini:",
    "",
    `Tugas: ${task.title}`,
    `Tanggal deadline: ${getDatePrefix(task.dueDate)}`,
    `Prioritas: ${task.priority}`,
    `Status: ${task.status}`,
    "",
    "Silakan periksa progres dan perbarui tugas Anda di Portal Staff.",
  ].join("\n");
}

type DatabaseLike = {
  select: (...args: any[]) => any;
  update: (...args: any[]) => any;
};

type TelegramSender = (chatId: string, message: string) => Promise<boolean>;

function getAffectedRows(result: unknown): number | undefined {
  if (result && typeof result === "object" && "affectedRows" in result) {
    const affectedRows = (result as { affectedRows?: unknown }).affectedRows;
    return typeof affectedRows === "number" ? affectedRows : undefined;
  }
  if (Array.isArray(result) && result[0] && typeof result[0] === "object" && "affectedRows" in result[0]) {
    const affectedRows = (result[0] as { affectedRows?: unknown }).affectedRows;
    return typeof affectedRows === "number" ? affectedRows : undefined;
  }
  return undefined;
}

export interface DailyReminderResult {
  targetDate: string;
  roomEligibleCount: number;
  roomSentCount: number;
  taskEligibleCount: number;
  taskSentCount: number;
  skippedRoomWithoutTelegram: number;
  skippedTaskWithoutTelegram: number;
}

interface DailyReminderDependencies {
  database: DatabaseLike;
  roomBookingsTable: typeof import("../drizzle/schema").roomBookings;
  bookingRoomsTable: typeof import("../drizzle/schema").bookingRooms;
  tasksTable: typeof import("../drizzle/schema").tasks;
  staffProfilesTable: typeof import("../drizzle/schema").staffProfiles;
  sendTelegramNotification: TelegramSender;
  now?: Date;
}

export async function runDailyTelegramReminders({
  database,
  roomBookingsTable,
  bookingRoomsTable,
  tasksTable,
  staffProfilesTable,
  sendTelegramNotification,
  now = new Date(),
}: DailyReminderDependencies): Promise<DailyReminderResult> {
  const targetDate = getJakartaDateString(now);
  const [roomCandidates, taskCandidates, staffProfiles] = await Promise.all([
    database
      .select()
      .from(roomBookingsTable)
      .where(and(eq(roomBookingsTable.status, "Disetujui"), eq(roomBookingsTable.eventDate, targetDate), isNull(roomBookingsTable.dailyReminderSentAt))),
    database
      .select()
      .from(tasksTable)
      .where(isNull(tasksTable.deadlineReminderSentAt)),
    database
      .select()
      .from(staffProfilesTable)
      .where(eq(staffProfilesTable.status, "Aktif")),
  ]);

  const activeTasks = (taskCandidates as Task[]).filter((task) => {
    const status = String(task.status);
    return getDatePrefix(task.dueDate) === targetDate && status !== "Selesai" && status !== "Tertunda";
  });
  const staffByUserId = new Map((staffProfiles as StaffProfile[]).map((profile) => [String(profile.userId), profile]));

  let roomSentCount = 0;
  let taskSentCount = 0;
  let skippedRoomWithoutTelegram = 0;
  let skippedTaskWithoutTelegram = 0;

  for (const booking of roomCandidates as RoomBooking[]) {
    if (!booking.telegramId) {
      skippedRoomWithoutTelegram++;
      continue;
    }

    const sentAt = new Date(now);
    const claimResult = await database.update(roomBookingsTable).set({ dailyReminderSentAt: sentAt }).where(
      and(eq(roomBookingsTable.id, booking.id), isNull(roomBookingsTable.dailyReminderSentAt)),
    );
    if (getAffectedRows(claimResult) === 0) continue;

    const rooms = await database.select().from(bookingRoomsTable).where(eq(bookingRoomsTable.bookingId, booking.id));
    const roomNames = (rooms as BookingRoom[]).map((room) => `${room.roomName} (${room.branch})`).join(", ");
    const sent = await sendTelegramNotification(
      booking.telegramId,
      buildRoomDailyReminderMessage(booking, roomNames),
    );

    if (sent) {
      roomSentCount++;
    } else {
      await database.update(roomBookingsTable).set({ dailyReminderSentAt: null }).where(
        and(eq(roomBookingsTable.id, booking.id), eq(roomBookingsTable.dailyReminderSentAt, sentAt)),
      );
    }
  }

  for (const task of activeTasks) {
    const profile = staffByUserId.get(String(task.staffId));
    if (!profile?.telegramChatId) {
      skippedTaskWithoutTelegram++;
      continue;
    }

    const sentAt = new Date(now);
    const claimResult = await database.update(tasksTable).set({ deadlineReminderSentAt: sentAt }).where(
      and(eq(tasksTable.id, task.id), isNull(tasksTable.deadlineReminderSentAt)),
    );
    if (getAffectedRows(claimResult) === 0) continue;

    const sent = await sendTelegramNotification(
      profile.telegramChatId,
      buildTaskDeadlineReminderMessage(task),
    );

    if (sent) {
      taskSentCount++;
    } else {
      await database.update(tasksTable).set({ deadlineReminderSentAt: null }).where(
        and(eq(tasksTable.id, task.id), eq(tasksTable.deadlineReminderSentAt, sentAt)),
      );
    }
  }

  return {
    targetDate,
    roomEligibleCount: (roomCandidates as RoomBooking[]).length,
    roomSentCount,
    taskEligibleCount: activeTasks.length,
    taskSentCount,
    skippedRoomWithoutTelegram,
    skippedTaskWithoutTelegram,
  };
}
