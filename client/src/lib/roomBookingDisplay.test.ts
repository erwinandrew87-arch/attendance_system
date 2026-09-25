import { describe, expect, it } from "vitest";
import { getRoomBookingDetails, getRoomBookingEventLabel, getRoomBookingReminderLabel } from "./roomBookingDisplay";

describe("room booking display helpers", () => {
  it("uses the separate event title and falls back to legacy purpose", () => {
    expect(getRoomBookingEventLabel("  Ibadah Pemuda  ", "Detail lama")).toBe("Ibadah Pemuda");
    expect(getRoomBookingEventLabel(null, "Detail lama")).toBe("Detail lama");
    expect(getRoomBookingEventLabel("   ")).toBe("Tanpa nama kegiatan");
    expect(getRoomBookingEventLabel(null)).toBe("Tanpa nama kegiatan");
  });

  it("keeps details separate while supporting legacy bookings", () => {
    expect(getRoomBookingDetails("  Menyiapkan alas duduk  ", "Judul lama")).toBe("Menyiapkan alas duduk");
    expect(getRoomBookingDetails(null, "Cool Blessing", "Cool Blessing")).toBe("");
    expect(getRoomBookingDetails(null, "Judul lama")).toBe("Judul lama");
  });

  it("reports reminder delivery state without exposing applicant data", () => {
    expect(getRoomBookingReminderLabel({ reminderSentAt: "2026-08-15T01:00:00.000Z", hasTelegram: true })).toBe("Reminder sudah dikirim");
    expect(getRoomBookingReminderLabel({ reminderSentAt: null, hasTelegram: true })).toBe("Akan dikirim otomatis H-1");
    expect(getRoomBookingReminderLabel({ reminderSentAt: null, hasTelegram: false })).toBe("Tidak ada ID Telegram");
  });
});
