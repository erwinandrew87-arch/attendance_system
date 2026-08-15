import { describe, expect, it, vi, afterEach } from "vitest";
import { sendTelegramNotification } from "./telegram";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("room booking Telegram notifications", () => {
  it("sends edited and cancelled booking text without Markdown parsing", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.method).toBe("POST");
      const body = JSON.parse(String(init?.body));
      expect(body.chat_id).toBe("123456");
      expect(body.text).toContain("Status: BATAL");
      expect(body.text).toContain("Ruang Konseling (Puri)");
      expect(body.parse_mode).toBeUndefined();
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "test-token");

    await expect(sendTelegramNotification(" 123456 ", "Status: BATAL\nRuang Konseling (Puri)")).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("skips notification when Telegram chat ID is empty", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "test-token");

    await expect(sendTelegramNotification("", "Perubahan booking")).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
