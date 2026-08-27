export type DuplicateRoomBookingRecord = {
  id: number;
  eventDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  status?: string | null;
  rooms?: Array<{ roomId?: number | null; id?: number | null; roomName?: string | null }>;
};

const ACTIVE_STATUSES = new Set(["Pending", "Disetujui"]);

function roomIds(booking: DuplicateRoomBookingRecord) {
  return (booking.rooms ?? [])
    .map((room) => room.roomId ?? room.id)
    .filter((roomId): roomId is number => typeof roomId === "number");
}

function overlaps(left: DuplicateRoomBookingRecord, right: DuplicateRoomBookingRecord) {
  return Boolean(
    left.eventDate &&
      left.eventDate === right.eventDate &&
      left.startTime &&
      left.endTime &&
      right.startTime &&
      right.endTime &&
      left.startTime < right.endTime &&
      right.startTime < left.endTime,
  );
}

export function getDuplicateRoomBookingIds(bookings: DuplicateRoomBookingRecord[]) {
  const duplicateIds = new Set<number>();

  for (const booking of bookings) {
    if (!ACTIVE_STATUSES.has(booking.status ?? "")) continue;
    const ids = roomIds(booking);
    if (new Set(ids).size !== ids.length) duplicateIds.add(booking.id);
  }

  for (let leftIndex = 0; leftIndex < bookings.length; leftIndex += 1) {
    const left = bookings[leftIndex];
    if (!ACTIVE_STATUSES.has(left.status ?? "")) continue;
    const leftRooms = new Set(roomIds(left));
    for (let rightIndex = leftIndex + 1; rightIndex < bookings.length; rightIndex += 1) {
      const right = bookings[rightIndex];
      if (!ACTIVE_STATUSES.has(right.status ?? "") || !overlaps(left, right)) continue;
      if (roomIds(right).some((roomId) => leftRooms.has(roomId))) {
        duplicateIds.add(left.id);
        duplicateIds.add(right.id);
      }
    }
  }

  return duplicateIds;
}

export function filterDuplicateRoomBookings<T extends DuplicateRoomBookingRecord>(bookings: T[], onlyDuplicates: boolean) {
  if (!onlyDuplicates) return bookings;
  const duplicateIds = getDuplicateRoomBookingIds(bookings);
  return bookings.filter((booking) => duplicateIds.has(booking.id));
}
