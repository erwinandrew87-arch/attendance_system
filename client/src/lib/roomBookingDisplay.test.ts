import { describe, expect, it } from "vitest";
import { getRoomBookingEventLabel, getRoomBookingReminderLabel } from "./roomBookingDisplay";

describe("room booking display helpers", () => {
  it("uses event purpose instead of applicant name for calendar labels", () => {
    expect(getRoomBookingEventLabel("  Ibadah Pemuda  ")).toBe("Ibadah Pemuda");
    expect(getRoomBookingEventLabel("   ")).toBe("Tanpa nama kegiatan");
    expect(getRoomBookingEventLabel(null)).toBe("Tanpa nama kegiatan");
  });

  it("reports reminder delivery state without exposing applicant data", () => {
    expect(getRoomBookingReminderLabel({ reminderSentAt: "2026-08-15T01:00:00.000Z", hasTelegram: true })).toBe("Reminder sudah dikirim");
    expect(getRoomBookingReminderLabel({ reminderSentAt: null, hasTelegram: true })).toBe("Akan dikirim otomatis H-1");
    expect(getRoomBookingReminderLabel({ reminderSentAt: null, hasTelegram: false })).toBe("Tidak ada ID Telegram");
  });
});
