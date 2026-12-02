import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, describe, expect, it, vi } from "vitest";
import { ROOM_BOOKING_COLUMNS, RoomBookingSchedule } from "./RoomBookingSchedule";

// Vitest's existing JSX transform is classic; the browser uses the automatic runtime.
vi.stubGlobal("React", React);
afterAll(() => vi.unstubAllGlobals());

const booking = {
  id: 1, bookingCode: "PIC-01", applicantName: "Pemohon QA", eventTitle: "Rapat Pelayanan",
  eventDetails: "Butuh mikrofon\nMeja 10 buah", eventPurpose: "Legacy", eventDate: "2026-12-02",
  startTime: "09:30", endTime: "11:00", status: "Disetujui",
  rooms: [{ roomName: "Main Hall", branch: "Puri" }, { roomName: "Lounge", branch: "HOB" }],
};
const render = (props: Parameters<typeof RoomBookingSchedule>[0]) => renderToStaticMarkup(React.createElement(RoomBookingSchedule, props));

describe("consistent room booking schedule", () => {
  it("renders the exact six-column order and corresponding mobile labels", () => {
    const html = render({ bookings: [booking] });
    const headings = Array.from(html.matchAll(/<th\b[^>]*>(.*?)<\/th>/g), match => match[1].replaceAll("&amp;", "&"));
    expect(headings).toEqual([...ROOM_BOOKING_COLUMNS]);
    const labels = Array.from(html.matchAll(/<dt\b[^>]*>(.*?)<\/dt>/g), match => match[1].replaceAll("&amp;", "&"));
    expect(labels).toEqual([...ROOM_BOOKING_COLUMNS]);
    expect(html).toContain('data-room-booking-view="table"');
    expect(html).toContain('data-room-booking-view="cards"');
  });

  it("contains the wide desktop table in its own width-bounded scroll area", () => {
    const html = render({ bookings: [booking] });
    const scrollArea = html.match(/<div\b[^>]*data-room-booking-view="table"[^>]*>/)?.[0] ?? "";
    expect(scrollArea).toContain("min-w-0");
    expect(scrollArea).toContain("max-w-full");
    expect(scrollArea).toContain("overflow-x-auto");
    expect(html).toContain("min-w-[1000px]");
  });

  it("keeps title/rooms, purpose and date/time in separate desktop cells", () => {
    const html = render({ bookings: [booking] });
    const cells = Array.from(html.matchAll(/<td\b[^>]*>(.*?)<\/td>/gs), match => match[1]);
    expect(cells[0]).toContain("PIC-01");
    expect(cells[1]).toContain("Rapat Pelayanan");
    expect(cells[1]).toContain("Main Hall (Puri)");
    expect(cells[1]).toContain("Lounge (HOB)");
    expect(cells[1]).not.toContain("Butuh mikrofon");
    expect(cells[2]).toContain("Butuh mikrofon");
    expect(cells[2]).not.toContain("Rapat Pelayanan");
    expect(cells[3]).toContain("2026-12-02");
    expect(cells[3]).toContain("09:30–11:00 WIB");
    expect(cells[4]).toContain("Disetujui");
  });

  it("provides only read-only Detail actions when no manager actions are passed", () => {
    const html = render({ bookings: [booking] });
    expect(html).toContain("Lihat detail PIC-01");
    expect(html).not.toContain(">Setujui<");
    expect(html).not.toContain(">Tolak<");
    expect(html).not.toContain(">Hapus<");
  });

  it("renders manager actions only from the portal-provided action renderer", () => {
    const html = render({ bookings: [booking], renderActions: () => React.createElement("button", null, "Kelola / Ubah") });
    expect(html).toContain(">Kelola / Ubah<");
    expect(html).not.toContain("Lihat detail PIC-01");
  });

  it("handles loading, empty-filter and error states", () => {
    expect(render({ bookings: [], isLoading: true })).toContain("Memuat pemesanan ruangan");
    expect(render({ bookings: [], emptyMessage: "Tidak ada jadwal pada tanggal ini." })).toContain("Tidak ada jadwal pada tanggal ini.");
    expect(render({ bookings: [], errorMessage: "Gagal memuat booking" })).toContain('role="alert"');
  });
});
