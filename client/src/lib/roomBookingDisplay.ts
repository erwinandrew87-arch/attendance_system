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

export type RoomBookingDisplayRecord = {
  id: number;
  bookingCode?: string | null;
  applicantName?: string | null;
  organization?: string | null;
  eventTitle?: string | null;
  eventDetails?: string | null;
  eventPurpose?: string | null;
  eventDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  status?: string | null;
  adminNotes?: string | null;
  rooms?: readonly { roomName: string; branch?: string | null }[] | null;
};

/** Keep business date strings intact: Jakarta calendar dates are not UTC instants. */
export function getRoomBookingDisplay(booking: RoomBookingDisplayRecord) {
  const start = booking.startTime?.trim().slice(0, 5);
  const end = booking.endTime?.trim().slice(0, 5);
  return {
    code: booking.bookingCode?.trim() || `#${booking.id}`,
    title: getRoomBookingEventLabel(booking.eventTitle, booking.eventPurpose),
    details: getRoomBookingDetails(booking.eventDetails, booking.eventPurpose, booking.eventTitle),
    rooms: (booking.rooms ?? []).map((room) => {
      const branch = room.branch?.trim();
      return branch ? `${room.roomName} (${branch})` : room.roomName;
    }),
    date: booking.eventDate?.trim() || "Tanggal belum tercatat",
    time: start && end ? `${start}–${end} WIB` : "Waktu belum tercatat",
    status: booking.status?.trim() || "Status belum tercatat",
  };
}
