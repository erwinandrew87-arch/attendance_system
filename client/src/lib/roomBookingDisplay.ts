export function getRoomBookingEventLabel(eventPurpose: unknown): string {
  if (typeof eventPurpose !== "string") return "Tanpa nama kegiatan";
  const label = eventPurpose.trim();
  return label || "Tanpa nama kegiatan";
}

export function getRoomBookingReminderLabel(input: {
  reminderSentAt?: unknown;
  hasTelegram: boolean;
}): string {
  if (input.reminderSentAt) return "Reminder sudah dikirim";
  if (input.hasTelegram) return "Akan dikirim otomatis H-1";
  return "Tidak ada ID Telegram";
}
