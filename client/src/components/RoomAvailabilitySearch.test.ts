import { describe, expect, it } from "vitest";
import { findAvailableRooms } from "./RoomAvailabilitySearch";

describe("findAvailableRooms", () => {
  const rooms = [
    { id: 1, roomName: "Aula Utama", branch: "Pusat" },
    { id: 2, roomName: "Ruang Rapat", branch: "Pusat" },
    { id: 3, roomName: "Ruang Musik", branch: "Gedung B" },
  ];

  it("excludes rooms occupied by pending or approved bookings that overlap", () => {
    const available = findAvailableRooms(
      rooms,
      [
        { id: 10, eventDate: "2026-08-25", startTime: "09:00", endTime: "10:00", status: "Pending", rooms: [{ roomId: 1 }] },
        { id: 11, eventDate: "2026-08-25", startTime: "10:00", endTime: "11:00", status: "Disetujui", rooms: [{ roomId: 2 }] },
        { id: 12, eventDate: "2026-08-25", startTime: "09:00", endTime: "12:00", status: "Ditolak", rooms: [{ roomId: 3 }] },
      ],
      "2026-08-25",
      "09:30",
      "10:30",
    );

    expect(available.map((room) => room.id)).toEqual([3]);
  });

  it("keeps a room available when the existing booking ends at the requested start time", () => {
    const available = findAvailableRooms(
      rooms,
      [{ id: 10, eventDate: "2026-08-25", startTime: "09:00", endTime: "10:00", status: "Disetujui", rooms: [{ id: 1 }] }],
      "2026-08-25",
      "10:00",
      "11:00",
    );

    expect(available.map((room) => room.id)).toContain(1);
  });

  it("returns no results until the requested date and times form a valid interval", () => {
    expect(findAvailableRooms(rooms, [], "2026-08-25", "", "10:00")).toEqual([]);
    expect(findAvailableRooms(rooms, [], "2026-08-25", "11:00", "10:00")).toEqual([]);
  });
});
