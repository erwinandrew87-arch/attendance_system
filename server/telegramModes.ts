import { and, eq, inArray } from "drizzle-orm";
import { bookingRooms, roomBookings, staffProfiles, tasks } from "../drizzle/schema";

export type TelegramDatabase = any;

export function jakartaTodayIso(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  return `${year}-${month}-${day}`;
}

export function parseTelegramChatId(value: string | null | undefined): number | null {
  if (!value || !/^-?\d+$/.test(value.trim())) return null;
  const parsed = Number(value.trim());
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export async function findStaffByChatId(database: TelegramDatabase, chatId: number) {
  const [staff] = await database
    .select()
    .from(staffProfiles)
    .where(eq(staffProfiles.telegramChatId, String(chatId)))
    .limit(1);
  return staff ?? null;
}

export async function linkStaffChatId(database: TelegramDatabase, accessCode: string, chatId: number) {
  const [staff] = await database
    .select()
    .from(staffProfiles)
    .where(and(eq(staffProfiles.accessCode, accessCode.toUpperCase().trim()), eq(staffProfiles.status, "Aktif")))
    .limit(1);
  if (!staff) return null;

  await database
    .update(staffProfiles)
    .set({ telegramChatId: String(chatId) })
    .where(eq(staffProfiles.id, staff.id));

  return { ...staff, telegramChatId: String(chatId) };
}

export async function listStaffDeadlineTasks(database: TelegramDatabase, staffUserId: number, dueDate: string) {
  return database
    .select({
      id: tasks.id,
      title: tasks.title,
      dueDate: tasks.dueDate,
      priority: tasks.priority,
      status: tasks.status,
    })
    .from(tasks)
    .where(
      and(
        eq(tasks.staffId, String(staffUserId)),
        eq(tasks.dueDate, dueDate),
        inArray(tasks.status, ["Dalam Proses", "Submit Done", "Tertunda"]),
      ),
    );
}

export async function listActiveStaffTasks(database: TelegramDatabase, staffUserId: number) {
  return database
    .select({
      id: tasks.id,
      title: tasks.title,
      dueDate: tasks.dueDate,
      priority: tasks.priority,
      status: tasks.status,
    })
    .from(tasks)
    .where(
      and(
        eq(tasks.staffId, String(staffUserId)),
        inArray(tasks.status, ["Dalam Proses", "Submit Done", "Tertunda"]),
      ),
    );
}

export async function listPendingRoomBookings(database: TelegramDatabase) {
  const bookings = await database
    .select({
      id: roomBookings.id,
      bookingCode: roomBookings.bookingCode,
      applicantName: roomBookings.applicantName,
      eventPurpose: roomBookings.eventPurpose,
      eventDate: roomBookings.eventDate,
      startTime: roomBookings.startTime,
      endTime: roomBookings.endTime,
      telegramId: roomBookings.telegramId,
    })
    .from(roomBookings)
    .where(eq(roomBookings.status, "Pending"));

  const result = [];
  for (const booking of bookings) {
    const rooms = await database
      .select({ roomName: bookingRooms.roomName, branch: bookingRooms.branch })
      .from(bookingRooms)
      .where(eq(bookingRooms.bookingId, booking.id));
    result.push({ ...booking, rooms });
  }
  return result;
}

export async function getRoomBookingForManager(database: TelegramDatabase, bookingCode: string) {
  const [booking] = await database
    .select()
    .from(roomBookings)
    .where(eq(roomBookings.bookingCode, bookingCode.toUpperCase().trim()))
    .limit(1);
  if (!booking) return null;
  const rooms = await database
    .select({ roomName: bookingRooms.roomName, branch: bookingRooms.branch })
    .from(bookingRooms)
    .where(eq(bookingRooms.bookingId, booking.id));
  return { ...booking, rooms };
}

export function formatStaffTaskList(
  tasksForStaff: Array<{ id: number; title: string; dueDate: string; priority: string; status: string }>,
  staffName: string,
) {
  if (tasksForStaff.length === 0) {
    return `📋 Tugas ${staffName}\n\nTidak ada tugas aktif atau tertunda saat ini.`;
  }

  const lines = tasksForStaff.map((task, index) =>
    `${index + 1}. ${task.title}\n   Status: ${task.status}\n   Deadline: ${task.dueDate}\n   Prioritas: ${task.priority}\n   ID: ${task.id}`,
  );
  return `📋 Tugas aktif dan tertunda — ${staffName}\n\n${lines.join("\n\n")}\n\nGunakan /deadline untuk melihat tugas yang deadline hari ini.`;
}

export function formatPendingRoomList(
  bookings: Array<{
    bookingCode: string;
    applicantName: string;
    eventPurpose: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    rooms: Array<{ roomName: string; branch: string }>;
  }>,
) {
  if (bookings.length === 0) return "🏛️ Tidak ada pemesanan ruangan yang menunggu persetujuan.";
  const lines = bookings.map((booking, index) => {
    const rooms = booking.rooms.map((room) => `${room.roomName} (${room.branch})`).join(", ");
    return `${index + 1}. ${booking.eventPurpose}\n   Kode: ${booking.bookingCode}\n   Pemohon: ${booking.applicantName}\n   Jadwal: ${booking.eventDate}, ${booking.startTime}–${booking.endTime}\n   Ruangan: ${rooms || "Belum tercatat"}`;
  });
  return `🏛️ Booking menunggu persetujuan\n\n${lines.join("\n\n")}\n\nGunakan /approve KODE atau /reject KODE alasan.`;
}
