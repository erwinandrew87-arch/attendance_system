import { describe, expect, it } from "vitest";
import {
  buildRoomDailyReminderMessage,
  buildTaskDeadlineReminderMessage,
  getJakartaDateString,
  runDailyTelegramReminders,
} from "./dailyTelegramReminders";
import { bookingRooms, roomBookings, staffProfiles, tasks } from "../drizzle/schema";

describe("daily Telegram reminders", () => {
  it("uses the Asia/Jakarta calendar date", () => {
    expect(getJakartaDateString(new Date("2026-08-14T17:00:00.000Z"))).toBe("2026-08-15");
    expect(getJakartaDateString(new Date("2026-08-15T16:00:00.000Z"))).toBe("2026-08-15");
  });

  it("keeps reminder messages scoped to the recipient's booking or task", () => {
    const roomMessage = buildRoomDailyReminderMessage(
      {
        applicantName: "Rina",
        bookingCode: "BK-123",
        eventDate: "2026-08-15",
        startTime: "09:00",
        endTime: "11:00",
        eventPurpose: "Rapat pelayanan",
      },
      "Ruang Puri (Puri)",
    );
    expect(roomMessage).toContain("Rapat pelayanan");
    expect(roomMessage).toContain("Ruang Puri (Puri)");
    expect(roomMessage).not.toContain("adminNotes");

    const taskMessage = buildTaskDeadlineReminderMessage({
      staffName: "Dina",
      title: "Perbarui jadwal pelayanan",
      dueDate: "2026-08-15",
      priority: "Tinggi",
      status: "Dalam Proses",
    });
    expect(taskMessage).toContain("Perbarui jadwal pelayanan");
    expect(taskMessage).toContain("Dalam Proses");
  });

  it("sends same-day room and active task reminders while skipping completed tasks", async () => {
    const room = {
      id: 10,
      applicantName: "Rina",
      bookingCode: "BK-123",
      eventDate: "2026-08-15",
      startTime: "09:00",
      endTime: "11:00",
      eventPurpose: "Rapat pelayanan",
      telegramId: "room-chat",
      status: "Disetujui",
      dailyReminderSentAt: null,
    } as any;
    const roomRows = [{ roomName: "Ruang Puri", branch: "Puri" }];
    const activeTask = {
      id: 20,
      staffId: "42",
      staffName: "Dina",
      title: "Perbarui jadwal pelayanan",
      dueDate: "2026-08-15",
      priority: "Tinggi",
      status: "Dalam Proses",
      deadlineReminderSentAt: null,
    } as any;
    const completedTask = { ...activeTask, id: 21, title: "Tugas selesai", status: "Selesai" };
    const staff = { userId: 42, personName: "Dina", status: "Aktif", telegramChatId: "staff-chat" } as any;
    const sent: Array<{ chatId: string; message: string }> = [];
    const updates: Array<{ table: unknown; values: unknown }> = [];

    const database = {
      select: () => ({
        from: (table: unknown) => ({
          where: async () => {
            if (table === roomBookings) return [room];
            if (table === tasks) return [activeTask, completedTask];
            if (table === staffProfiles) return [staff];
            if (table === bookingRooms) return roomRows;
            return [];
          },
        }),
      }),
      update: (table: unknown) => ({
        set: (values: unknown) => ({
          where: async () => {
            updates.push({ table, values });
            return { affectedRows: 1 };
          },
        }),
      }),
    };

    const result = await runDailyTelegramReminders({
      database,
      roomBookingsTable: roomBookings,
      bookingRoomsTable: bookingRooms,
      tasksTable: tasks,
      staffProfilesTable: staffProfiles,
      sendTelegramNotification: async (chatId, message) => {
        sent.push({ chatId, message });
        return true;
      },
      now: new Date("2026-08-15T02:30:00.000Z"),
    });

    expect(result).toMatchObject({
      targetDate: "2026-08-15",
      roomEligibleCount: 1,
      roomSentCount: 1,
      taskEligibleCount: 1,
      taskSentCount: 1,
    });
    expect(sent.map((entry) => entry.chatId)).toEqual(["room-chat", "staff-chat"]);
    expect(updates).toHaveLength(2);
  });

  it("does not send when another job has already claimed the reminder", async () => {
    const room = {
      id: 10,
      applicantName: "Rina",
      bookingCode: "BK-123",
      eventDate: "2026-08-15",
      startTime: "09:00",
      endTime: "11:00",
      eventPurpose: "Rapat pelayanan",
      telegramId: "room-chat",
      status: "Disetujui",
      dailyReminderSentAt: null,
    } as any;
    const sent: string[] = [];

    const database = {
      select: () => ({
        from: (table: unknown) => ({
          where: async () => {
            if (table === roomBookings) return [room];
            if (table === tasks || table === staffProfiles) return [];
            if (table === bookingRooms) return [];
            return [];
          },
        }),
      }),
      update: () => ({
        set: () => ({
          where: async () => ({ affectedRows: 0 }),
        }),
      }),
    };

    const result = await runDailyTelegramReminders({
      database,
      roomBookingsTable: roomBookings,
      bookingRoomsTable: bookingRooms,
      tasksTable: tasks,
      staffProfilesTable: staffProfiles,
      sendTelegramNotification: async (chatId) => {
        sent.push(chatId);
        return true;
      },
      now: new Date("2026-08-15T02:30:00.000Z"),
    });

    expect(result.roomSentCount).toBe(0);
    expect(sent).toEqual([]);
  });
});
