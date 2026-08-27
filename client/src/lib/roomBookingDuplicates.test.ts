import { describe, expect, it } from "vitest";
import { filterDuplicateRoomBookings, getDuplicateRoomBookingIds } from "./roomBookingDuplicates";

const booking = (id: number, startTime: string, endTime: string, status = "Pending") => ({
  id,
  eventDate: "2026-09-14",
  startTime,
  endTime,
  status,
  rooms: [{ roomId: 10, roomName: "Hall" }],
});

describe("room booking duplicate detection", () => {
  it("marks both active bookings when the same room overlaps", () => {
    expect(getDuplicateRoomBookingIds([booking(1, "19:00", "21:00"), booking(2, "20:00", "22:00")])).toEqual(new Set([1, 2]));
  });

  it("does not mark adjacent, rejected, or different-room bookings", () => {
    expect(getDuplicateRoomBookingIds([
      booking(1, "19:00", "20:00"),
      booking(2, "20:00", "21:00"),
      booking(3, "19:30", "20:30", "Ditolak"),
      { ...booking(4, "19:30", "20:30"), rooms: [{ roomId: 11, roomName: "Room B" }] },
    ])).toEqual(new Set());
  });

  it("filters only the bookings that need manual review", () => {
    const records = [booking(1, "19:00", "21:00"), booking(2, "20:00", "22:00"), booking(3, "22:00", "23:00")];
    expect(filterDuplicateRoomBookings(records, true).map((record) => record.id)).toEqual([1, 2]);
    expect(filterDuplicateRoomBookings(records, false)).toEqual(records);
  });
});
