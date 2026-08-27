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

export function validateRoomBookingWindow(input: RoomBookingTimeWindow): void {
  if (input.startTime >= input.endTime) {
    throw new Error("Jam mulai harus lebih awal daripada jam selesai.");
  }
  if (uniqueRoomIds(input.roomIds).length === 0) {
    throw new Error("Pilih minimal satu ruangan yang valid.");
  }
}
