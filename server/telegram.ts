export async function sendTelegramNotification(chatId: string, message: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !chatId) {
    console.log("[Telegram] Bot token or chat ID missing, skipping notification.");
    return false;
  }

  try {
    const cleanedChatId = chatId.trim();
    const url = `https://api.telegram.org/bot${token}/sendMessage`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: cleanedChatId,
        text: message,
        parse_mode: "Markdown",
      }),
    });

    const data = (await response.json()) as { ok: boolean; description?: string };
    if (!data.ok) {
      console.error(`[Telegram] Failed to send message to ${cleanedChatId}:`, data.description);
      return false;
    }

    console.log(`[Telegram] Successfully sent notification to chat ID ${cleanedChatId}`);
    return true;
  } catch (error) {
    console.error("[Telegram] Error sending notification:", error);
    return false;
  }
}
