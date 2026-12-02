export type StaffRoomCalendarBooking = {
  id: number;
  bookingCode?: string | null;
  status?: string | null;
  eventTitle?: string | null;
  eventDetails?: string | null;
  eventPurpose: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  rooms: Array<{ roomName: string; branch: string }>;
};

export function getStaffCalendarMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function getStaffCalendarRange(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    startDate: `${year}-${String(month).padStart(2, "0")}-01`,
    endDate: `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function getStaffCalendarCells(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  const firstDayOffset = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  return Array.from({ length: 42 }, (_, index) => {
    const day = index - firstDayOffset + 1;
    if (day < 1 || day > daysInMonth) return null;
    return {
      day,
      key: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    };
  });
}

export function formatStaffCalendarMonth(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

export function groupStaffRoomCalendarBookings(bookings: StaffRoomCalendarBooking[]) {
  const grouped = new Map<string, StaffRoomCalendarBooking[]>();
  for (const booking of bookings) {
    const dayBookings = grouped.get(booking.eventDate) ?? [];
    dayBookings.push(booking);
    grouped.set(booking.eventDate, dayBookings);
  }
  return grouped;
}
