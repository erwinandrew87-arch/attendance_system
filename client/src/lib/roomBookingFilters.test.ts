import { describe, expect, it } from "vitest";
import { filterAndSortRoomBookings, getRoomBookingQueueCounts } from "./roomBookingFilters";

const bookings = [
  { id: 1, status: "Disetujui", eventDate: "2026-08-22", startTime: "09:00", createdAt: "2026-08-20T08:00:00.000Z", rooms: [{ roomId: 10 }] },
  { id: 2, status: "Pending", eventDate: "2026-08-21", startTime: "13:00", createdAt: "2026-08-21T08:00:00.000Z", rooms: [{ roomId: 11 }] },
  { id: 3, status: "Ditolak", eventDate: "2026-08-21", startTime: "08:00", createdAt: "2026-08-19T08:00:00.000Z", rooms: [{ roomId: 10 }] },
];

describe("room booking filters", () => {
  it("keeps the action queue limited to pending bookings and processed history separate", () => {
    expect(filterAndSortRoomBookings(bookings, { queue: "Perlu tindakan" }).map((booking) => booking.id)).toEqual([2]);
    expect(filterAndSortRoomBookings(bookings, { queue: "Sudah ditindak" }).map((booking) => booking.id)).toEqual([1, 3]);
  });

  it("combines room and event-date filters", () => {
    expect(filterAndSortRoomBookings(bookings, { queue: "Semua", roomId: "10", eventDate: "2026-08-21" }).map((booking) => booking.id)).toEqual([3]);
  });

  it("sorts by schedule while preserving the source array", () => {
    expect(filterAndSortRoomBookings(bookings, { queue: "Semua", sort: "Tanggal terdekat" }).map((booking) => booking.id)).toEqual([3, 2, 1]);
    expect(bookings.map((booking) => booking.id)).toEqual([1, 2, 3]);
  });

  it("reports pending, processed, and total counts", () => {
    expect(getRoomBookingQueueCounts(bookings)).toEqual({ pending: 1, processed: 2, total: 3 });
  });
});
