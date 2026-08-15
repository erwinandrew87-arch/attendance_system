import { describe, expect, it } from "vitest";
import { stripTelegramFormatting } from "./telegramBot";

describe("telegram message formatting", () => {
  it("removes Markdown control characters before sending plain text", () => {
    expect(stripTelegramFormatting("*Nama* _kode_ `catatan` \\teks")).toBe("Nama kode catatan teks");
  });

  it("preserves normal Indonesian text, punctuation, and emoji", () => {
    const text = "👋 Shalom! Kode: RUANGPIC. Pilih /pesan untuk mulai.";
    expect(stripTelegramFormatting(text)).toBe(text);
  });
});
