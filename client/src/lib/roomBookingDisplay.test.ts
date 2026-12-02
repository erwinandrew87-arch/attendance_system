import { describe, expect, it } from "vitest";
import { getRoomBookingDetails, getRoomBookingDisplay, getRoomBookingEventLabel, getRoomBookingReminderLabel } from "./roomBookingDisplay";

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

  it("maps distinct event and need fields, all rooms and Jakarta date/time", () => {
    expect(getRoomBookingDisplay({
      id: 12, bookingCode: "  PIC-0012 ", eventTitle: "  Rapat Pelayanan ",
      eventPurpose: "Nama lama", eventDetails: " Mikrofon dan proyektor\nSusun meja ",
      eventDate: "2026-12-02", startTime: "09:30:00", endTime: "11:00:00", status: "Disetujui",
      rooms: [{ roomName: "Main Hall", branch: "Puri" }, { roomName: "Lounge", branch: "HOB" }],
    })).toEqual({
      code: "PIC-0012", title: "Rapat Pelayanan", details: "Mikrofon dan proyektor\nSusun meja",
      rooms: ["Main Hall (Puri)", "Lounge (HOB)"], date: "2026-12-02", time: "09:30–11:00 WIB", status: "Disetujui",
    });
  });

  it("does not use an event name as new booking needs when details are absent", () => {
    const display = getRoomBookingDisplay({ id: 1, eventTitle: "Ibadah", eventPurpose: "Ibadah", eventDetails: null });
    expect(display.title).toBe("Ibadah");
    expect(display.details).toBe("");
  });

  it("retains legacy needs, without fabricating booking codes or statuses", () => {
    const display = getRoomBookingDisplay({ id: 42, eventPurpose: "Keperluan lama", rooms: [{ roomName: "Ruang Rapat" }] });
    expect(display).toMatchObject({ code: "#42", title: "Keperluan lama", details: "Keperluan lama", rooms: ["Ruang Rapat"], status: "Status belum tercatat" });
    expect(display.date).toBe("Tanggal belum tercatat");
    expect(display.time).toBe("Waktu belum tercatat");
  });
});
