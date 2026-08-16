import { describe, expect, it } from "vitest";
import {
  formatPendingRoomList,
  formatStaffTaskList,
  jakartaTodayIso,
  parseTelegramChatId,
} from "./telegramModes";

describe("Telegram access modes", () => {
  it("uses the Jakarta calendar date for deadline commands", () => {
    expect(jakartaTodayIso(new Date("2026-08-15T17:00:00.000Z"))).toBe("2026-08-16");
    expect(jakartaTodayIso(new Date("2026-08-16T15:59:59.000Z"))).toBe("2026-08-16");
  });

  it("accepts valid Telegram chat IDs and rejects unsafe values", () => {
    expect(parseTelegramChatId(" 123456789 ")).toBe(123456789);
    expect(parseTelegramChatId("-1001234567890")).toBe(-1001234567890);
    expect(parseTelegramChatId("staff-chat")).toBeNull();
    expect(parseTelegramChatId("9007199254740992")).toBeNull();
  });

  it("shows only the staff member's active or pending tasks", () => {
    const message = formatStaffTaskList(
      [
        {
          id: 10,
          title: "Persiapan ibadah Minggu",
          dueDate: "2026-08-16",
          priority: "Tinggi",
          status: "Dalam Proses",
        },
        {
          id: 11,
          title: "Menunggu konfirmasi vendor",
          dueDate: "2026-08-18",
          priority: "Normal",
          status: "Tertunda",
        },
      ],
      "Dina",
    );

    expect(message).toContain("Persiapan ibadah Minggu");
    expect(message).toContain("Menunggu konfirmasi vendor");
    expect(message).not.toContain("adminNotes");
    expect(message).not.toContain("Telegram");
  });

  it("shows pending room bookings with an approval command but no private Telegram identifier", () => {
    const message = formatPendingRoomList([
      {
        bookingCode: "BK-ROOM-01",
        applicantName: "Rina",
        eventPurpose: "Rapat pelayanan",
        eventDate: "2026-08-16",
        startTime: "09:00",
        endTime: "11:00",
        rooms: [{ roomName: "Ruang Utama", branch: "Puri" }],
      },
    ]);

    expect(message).toContain("BK-ROOM-01");
    expect(message).toContain("/approve KODE");
    expect(message).toContain("/reject KODE alasan");
    expect(message).not.toContain("telegramId");
  });
});
