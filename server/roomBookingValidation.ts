export type RoomBookingTimeWindow = {
  eventDate: string;
  startTime: string;
  endTime: string;
  roomIds: number[];
};

export const ACTIVE_ROOM_BOOKING_STATUSES = ["Pending", "Disetujui"] as const;

export function hasRoomBookingTimeOverlap(
  startTime: string,
  endTime: string,
  otherStartTime: string,
  otherEndTime: string,
): boolean {
  return startTime < otherEndTime && otherStartTime < endTime;
}

export function uniqueRoomIds(roomIds: number[]): number[] {
  return Array.from(new Set(roomIds.filter((roomId) => Number.isInteger(roomId) && roomId > 0)));
}

export function validateRoomBookingDate(eventDate: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    throw new Error("Format tanggal harus YYYY-MM-DD, contoh: 2026-08-25. Format YYYY-DD-MM tidak diterima.");
  }
  const [year, month, day] = eventDate.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    throw new Error("Tanggal tidak valid. Gunakan urutan YYYY-MM-DD (tahun-bulan-tanggal) dan pastikan tanggalnya benar.");
  }
}

export function validateRoomBookingWindow(input: RoomBookingTimeWindow): void {
  validateRoomBookingDate(input.eventDate);
  if (input.startTime >= input.endTime) {
    throw new Error("Jam mulai harus lebih awal daripada jam selesai.");
  }
  if (uniqueRoomIds(input.roomIds).length === 0) {
    throw new Error("Pilih minimal satu ruangan yang valid.");
  }
}
