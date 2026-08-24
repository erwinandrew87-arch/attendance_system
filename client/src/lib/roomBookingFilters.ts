export type RoomBookingQueue = "Perlu tindakan" | "Sudah ditindak" | "Semua";
export type RoomBookingSort = "Terbaru masuk" | "Tanggal terdekat" | "Tanggal terjauh";

export type RoomBookingFilterOptions = {
  queue: RoomBookingQueue;
  status?: string;
  roomId?: string;
  eventDate?: string;
  sort?: RoomBookingSort;
};

export function isProcessedRoomBookingStatus(status: string) {
  return status === "Disetujui" || status === "Ditolak" || status === "Batal";
}

function bookingScheduleKey(booking: any) {
  return `${booking.eventDate ?? ""} ${booking.startTime ?? ""}`;
}

function bookingCreatedTime(booking: any) {
  const value = booking.createdAt;
  if (value instanceof Date) return value.getTime();
  const timestamp = value ? new Date(value).getTime() : Number(booking.id ?? 0);
  return Number.isFinite(timestamp) ? timestamp : Number(booking.id ?? 0);
}

export function filterAndSortRoomBookings<T extends { status?: string; eventDate?: string; rooms?: Array<{ roomId?: number; id?: number }> }>(bookings: T[], options: RoomBookingFilterOptions) {
  const filtered = bookings.filter((booking) => {
    const status = booking.status ?? "";
    if (options.queue === "Perlu tindakan" && status !== "Pending") return false;
    if (options.queue === "Sudah ditindak" && !isProcessedRoomBookingStatus(status)) return false;
    if (options.status && options.status !== "Semua status" && status !== options.status) return false;
    if (options.eventDate && booking.eventDate !== options.eventDate) return false;
    if (options.roomId && !(booking.rooms ?? []).some((room) => String(room.roomId ?? room.id ?? "") === options.roomId)) return false;
    return true;
  });

  return [...filtered].sort((left, right) => {
    if (options.sort === "Tanggal terdekat") return bookingScheduleKey(left).localeCompare(bookingScheduleKey(right));
    if (options.sort === "Tanggal terjauh") return bookingScheduleKey(right).localeCompare(bookingScheduleKey(left));
    return bookingCreatedTime(right) - bookingCreatedTime(left);
  });
}

export function getRoomBookingQueueCounts(bookings: Array<{ status?: string }>) {
  return {
    pending: bookings.filter((booking) => booking.status === "Pending").length,
    processed: bookings.filter((booking) => isProcessedRoomBookingStatus(booking.status ?? "")).length,
    total: bookings.length,
  };
}
