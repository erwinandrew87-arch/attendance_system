import { describe, expect, it } from "vitest";
import {
  formatStaffCalendarMonth,
  getStaffCalendarCells,
  getStaffCalendarRange,
  groupStaffRoomCalendarBookings,
  type StaffRoomCalendarBooking,
} from "./staffRoomCalendar";

describe("staff room calendar helpers", () => {
  it("builds an inclusive month range with the correct final day", () => {
    expect(getStaffCalendarRange("2026-02")).toEqual({ startDate: "2026-02-01", endDate: "2026-02-28" });
    expect(getStaffCalendarRange("2028-02")).toEqual({ startDate: "2028-02-01", endDate: "2028-02-29" });
  });

  it("creates a stable six-week calendar grid", () => {
    const cells = getStaffCalendarCells("2026-08");
    expect(cells).toHaveLength(42);
    expect(cells.filter(Boolean)).toHaveLength(31);
    expect(cells.find((cell) => cell?.key === "2026-08-01")?.day).toBe(1);
  });

  it("groups approved booking display data by event date", () => {
    const grouped = groupStaffRoomCalendarBookings([
      { id: 1, eventPurpose: "Ibadah Pemuda", eventDate: "2026-08-15", startTime: "09:00", endTime: "11:00", rooms: [{ roomName: "Main Hall Puri", branch: "Puri" }] },
      { id: 2, eventPurpose: "Rapat", eventDate: "2026-08-15", startTime: "13:00", endTime: "14:00", rooms: [{ roomName: "Lounge HOB", branch: "HOB" }] },
    ]);
    expect(grouped.get("2026-08-15")?.map((booking) => booking.id)).toEqual([1, 2]);
    expect(grouped.has("2026-08-16")).toBe(false);
  });

  it("preserves title, details, booking code, status, and multiple rooms when grouping", () => {
    const booking: StaffRoomCalendarBooking = {
      id: 3,
      bookingCode: "ROOM-20260815-003",
      status: "Disetujui",
      eventTitle: "Pelatihan Pelayan",
      eventDetails: "Siapkan proyektor dan 30 kursi.",
      eventPurpose: "Keperluan lama",
      eventDate: "2026-08-15",
      startTime: "15:00",
      endTime: "17:00",
      rooms: [
        { roomName: "Main Hall Puri", branch: "Puri" },
        { roomName: "Lounge HOB", branch: "HOB" },
      ],
    };

    const grouped = groupStaffRoomCalendarBookings([booking]);

    expect(grouped.get("2026-08-15")).toEqual([booking]);
    expect(grouped.get("2026-08-15")?.[0]).toBe(booking);
    expect(grouped.get("2026-08-15")?.[0]).toMatchObject({
      eventTitle: "Pelatihan Pelayan",
      eventDetails: "Siapkan proyektor dan 30 kursi.",
      bookingCode: "ROOM-20260815-003",
      status: "Disetujui",
      rooms: booking.rooms,
    });
    expect(grouped.get("2026-08-15")?.[0].rooms).toHaveLength(2);
  });

  it("formats the month label in Indonesian", () => {
    expect(formatStaffCalendarMonth("2026-08")).toContain("2026");
  });
});
