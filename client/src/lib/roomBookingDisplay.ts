export function getRoomBookingEventLabel(eventTitle: unknown, legacyPurpose?: unknown): string {
  const title = typeof eventTitle === "string" ? eventTitle.trim() : "";
  if (title) return title;
  const legacy = typeof legacyPurpose === "string" ? legacyPurpose.trim() : "";
  return legacy || "Tanpa nama kegiatan";
}

export function getRoomBookingDetails(eventDetails: unknown, legacyPurpose?: unknown, eventTitle?: unknown): string {
  if (typeof eventDetails === "string" && eventDetails.trim()) return eventDetails.trim();
  if (typeof eventTitle === "string" && eventTitle.trim()) return "";
  return typeof legacyPurpose === "string" ? legacyPurpose.trim() : "";
}

export function getRoomBookingReminderLabel(input: {
  reminderSentAt?: unknown;
  hasTelegram: boolean;
}): string {
  if (input.reminderSentAt) return "Reminder sudah dikirim";
  if (input.hasTelegram) return "Akan dikirim otomatis H-1";
  return "Tidak ada ID Telegram";
}
