export type DuplicateRoomBookingRecord = {
  id: number;
  bookingCode?: string | null;
  applicantName?: string | null;
  eventDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  status?: string | null;
  rooms?: Array<{ roomId?: number | null; id?: number | null; roomName?: string | null; branch?: string | null }>;
};

export type RoomBookingConflictGroup<T extends DuplicateRoomBookingRecord = DuplicateRoomBookingRecord> = {
  key: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  roomNames: string[];
  bookings: T[];
};

const ACTIVE_STATUSES = new Set(["Pending", "Disetujui"]);

function roomIds(booking: DuplicateRoomBookingRecord) {
  return (booking.rooms ?? [])
    .map((room) => room.roomId ?? room.id)
    .filter((roomId): roomId is number => typeof roomId === "number");
}

function roomNames(booking: DuplicateRoomBookingRecord) {
  return (booking.rooms ?? []).map((room) => room.roomName).filter((name): name is string => Boolean(name));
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

function sharesRoom(left: DuplicateRoomBookingRecord, right: DuplicateRoomBookingRecord) {
  const rightRooms = new Set(roomIds(right));
  return roomIds(left).some((roomId) => rightRooms.has(roomId));
}

export function getRoomBookingConflictGroups<T extends DuplicateRoomBookingRecord>(bookings: T[]): RoomBookingConflictGroup<T>[] {
  const groups: T[][] = [];
  const visited = new Set<number>();
  const conflicts = (left: T, right: T) => {
    if (!overlaps(left, right) || !sharesRoom(left, right)) return false;
    return ACTIVE_STATUSES.has(left.status ?? "") || ACTIVE_STATUSES.has(right.status ?? "");
  };

  for (const booking of bookings) {
    const ids = roomIds(booking);
    if (ACTIVE_STATUSES.has(booking.status ?? "") && new Set(ids).size !== ids.length) {
      groups.push([booking]);
    }
  }

  for (const start of bookings) {
    if (visited.has(start.id)) continue;
    const component: T[] = [];
    const queue = [start];
    visited.add(start.id);
    while (queue.length > 0) {
      const current = queue.shift()!;
      component.push(current);
      for (const candidate of bookings) {
        if (!visited.has(candidate.id) && conflicts(current, candidate)) {
          visited.add(candidate.id);
          queue.push(candidate);
        }
      }
    }
    if (component.length > 1) groups.push(component);
  }

  return groups.map((component, index) => {
    const dates = component.map((booking) => booking.eventDate ?? "").filter(Boolean).sort();
    const starts = component.map((booking) => booking.startTime ?? "").filter(Boolean).sort();
    const ends = component.map((booking) => booking.endTime ?? "").filter(Boolean).sort();
    return {
      key: `${dates[0] ?? "unknown"}-${starts[0] ?? ""}-${ends[ends.length - 1] ?? ""}-${index}`,
      eventDate: dates[0] ?? "-",
      startTime: starts[0] ?? "-",
      endTime: ends[ends.length - 1] ?? "-",
      roomNames: Array.from(new Set(component.flatMap(roomNames))),
      bookings: component,
    };
  });
}

export function getDuplicateRoomBookingIds(bookings: DuplicateRoomBookingRecord[]) {
  return new Set(getRoomBookingConflictGroups(bookings).flatMap((group) => group.bookings.map((booking) => booking.id)));
}

export function filterDuplicateRoomBookings<T extends DuplicateRoomBookingRecord>(bookings: T[], onlyDuplicates: boolean) {
  if (!onlyDuplicates) return bookings;
  const duplicateIds = getDuplicateRoomBookingIds(bookings);
  return bookings.filter((booking) => duplicateIds.has(booking.id));
}
