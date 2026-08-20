import { describe, expect, it } from "vitest";
import {
  buildAdminBookingActionKeyboard,
  isAdminAccessCode,
  parseAdminBookingAction,
  stripTelegramFormatting,
} from "./telegramBot";

describe("telegram message formatting", () => {
  it("removes Markdown control characters before sending plain text", () => {
    expect(stripTelegramFormatting("*Nama* _kode_ `catatan` \\teks")).toBe("Nama kode catatan teks");
  });

  it("preserves normal Indonesian text, punctuation, and emoji", () => {
    const text = "👋 Shalom! Kode: RUANGPIC. Pilih /pesan untuk mulai.";
    expect(stripTelegramFormatting(text)).toBe(text);
  });
});

describe("telegram admin room-booking controls", () => {
  it("recognizes only ADMINPIC as the admin access code", () => {
    expect(isAdminAccessCode(" adminpic ")).toBe(true);
    expect(isAdminAccessCode("RUANGPIC")).toBe(false);
  });

  it("parses approve and reject callback payloads with a booking id", () => {
    expect(parseAdminBookingAction("booking_approve_42")).toEqual({ action: "approve", bookingId: 42 });
    expect(parseAdminBookingAction("booking_reject_7")).toEqual({ action: "reject", bookingId: 7 });
    expect(parseAdminBookingAction("booking_approve_0")).toBeNull();
    expect(parseAdminBookingAction("room_42")).toBeNull();
  });

  it("builds two inline actions for every pending booking", () => {
    expect(buildAdminBookingActionKeyboard(42)).toEqual({
      inline_keyboard: [[
        { text: "✅ Setujui", callback_data: "booking_approve_42" },
        { text: "❌ Tolak", callback_data: "booking_reject_42" },
      ]],
    });
  });
});
