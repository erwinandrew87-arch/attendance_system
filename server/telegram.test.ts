import { describe, expect, it } from "vitest";

describe("Telegram bot configuration", () => {
  it("validates the configured bot token with Telegram getMe", async () => {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    expect(token, "TELEGRAM_BOT_TOKEN harus tersedia untuk validasi").toBeTruthy();

    const response = await fetch(`https://api.telegram.org/bot${token}/getMe`);
    const payload = (await response.json()) as { ok: boolean; result?: { is_bot?: boolean } };

    expect(response.ok).toBe(true);
    expect(payload.ok).toBe(true);
    expect(payload.result?.is_bot).toBe(true);
  }, 15000);
});

// Ensure the secret value is never included in test output or assertion messages.
void 0;
