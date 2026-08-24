import { useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, Clock3, Search, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export type RoomAvailabilityCatalog = {
  id: number;
  roomName: string;
  branch?: string | null;
  capacity?: number | null;
  description?: string | null;
};

export type RoomAvailabilityBooking = {
  id: number;
  eventDate: string;
  startTime: string;
  endTime: string;
  status: string;
  rooms?: Array<{ roomId?: number | null; id?: number | null; roomName?: string | null }>;
};

const ACTIVE_BOOKING_STATUSES = new Set(["Pending", "Disetujui"]);

function overlaps(startA: string, endA: string, startB: string, endB: string) {
  return startA < endB && endA > startB;
}

function buildTimeOptions() {
  return Array.from({ length: 48 }, (_, index) => {
    const hour = Math.floor(index / 2).toString().padStart(2, "0");
    const minute = index % 2 === 0 ? "00" : "30";
    return `${hour}:${minute}`;
  });
}

const TIME_OPTIONS = buildTimeOptions();

export function findAvailableRooms(
  rooms: RoomAvailabilityCatalog[],
  bookings: RoomAvailabilityBooking[],
  eventDate: string,
  startTime: string,
  endTime: string,
) {
  if (!eventDate || !startTime || !endTime || startTime >= endTime) return [];
  const occupiedRoomIds = new Set<number>();
  for (const booking of bookings) {
    if (booking.eventDate !== eventDate || !ACTIVE_BOOKING_STATUSES.has(booking.status)) continue;
    if (!overlaps(startTime, endTime, booking.startTime, booking.endTime)) continue;
    for (const room of booking.rooms ?? []) {
      const roomId = room.roomId ?? room.id;
      if (typeof roomId === "number") occupiedRoomIds.add(roomId);
    }
  }
  return rooms.filter((room) => !occupiedRoomIds.has(room.id));
}

export function RoomAvailabilitySearch({
  rooms,
  bookings,
  compact = false,
}: {
  rooms: RoomAvailabilityCatalog[];
  bookings: RoomAvailabilityBooking[];
  compact?: boolean;
}) {
  const [eventDate, setEventDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const availableRooms = useMemo(
    () => findAvailableRooms(rooms, bookings, eventDate, startTime, endTime),
    [rooms, bookings, eventDate, startTime, endTime],
  );
  const invalidTime = Boolean(startTime && endTime && startTime >= endTime);

  const reset = () => {
    setEventDate("");
    setStartTime("");
    setEndTime("");
    setHasSearched(false);
  };

  return (
    <div className={`rounded-2xl border border-emerald-200 bg-emerald-50/60 ${compact ? "p-4" : "p-5"}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-950"><Search className="h-4 w-4" /> Cari Ruangan Kosong</div>
          <p className="mt-1 text-xs leading-5 text-emerald-800">Pilih tanggal dan jam untuk melihat ruangan yang tidak memiliki bentrokan booking Pending atau Disetujui.</p>
        </div>
        {hasSearched && <Button type="button" variant="ghost" size="sm" onClick={reset} className="w-fit text-xs text-emerald-800 hover:bg-emerald-100"><XCircle className="mr-1 h-3.5 w-3.5" />Reset</Button>}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="space-y-1.5 text-xs font-semibold text-slate-700">
          <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-emerald-700" />Tanggal</span>
          <input type="date" value={eventDate} onChange={(event) => { setEventDate(event.target.value); setHasSearched(false); }} className="h-10 w-full rounded-xl border border-emerald-200 bg-white px-3 text-xs font-normal outline-none focus:border-emerald-500" />
        </label>
        <label className="space-y-1.5 text-xs font-semibold text-slate-700">
          <span className="flex items-center gap-1"><Clock3 className="h-3.5 w-3.5 text-emerald-700" />Jam mulai</span>
          <select value={startTime} onChange={(event) => { setStartTime(event.target.value); setHasSearched(false); }} className="h-10 w-full rounded-xl border border-emerald-200 bg-white px-3 text-xs font-normal outline-none focus:border-emerald-500">
            <option value="">Pilih jam mulai</option>
            {TIME_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
          </select>
        </label>
        <label className="space-y-1.5 text-xs font-semibold text-slate-700">
          <span className="flex items-center gap-1"><Clock3 className="h-3.5 w-3.5 text-emerald-700" />Jam selesai</span>
          <select value={endTime} onChange={(event) => { setEndTime(event.target.value); setHasSearched(false); }} className="h-10 w-full rounded-xl border border-emerald-200 bg-white px-3 text-xs font-normal outline-none focus:border-emerald-500">
            <option value="">Pilih jam selesai</option>
            {TIME_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => setHasSearched(true)} disabled={!eventDate || !startTime || !endTime || invalidTime} className="bg-emerald-700 text-xs text-white hover:bg-emerald-800"><Search className="mr-1.5 h-3.5 w-3.5" />Cari Ketersediaan</Button>
        {invalidTime && <span className="text-xs font-medium text-rose-700">Jam mulai harus lebih awal dari jam selesai.</span>}
      </div>
      {hasSearched && !invalidTime && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-slate-900">{availableRooms.length} ruangan tersedia</p>
            <p className="text-xs text-slate-500">{eventDate} · {startTime}–{endTime}</p>
          </div>
          {availableRooms.length > 0 ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {availableRooms.map((room) => (
                <div key={room.id} className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-900">{room.roomName}</p><p className="text-[11px] text-slate-500">{room.branch || "-"}{room.capacity ? ` · Kapasitas ${room.capacity}` : ""}</p></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700"><XCircle className="h-4 w-4 shrink-0" />Tidak ada ruangan yang tersedia pada tanggal dan jam tersebut.</div>
          )}
        </div>
      )}
    </div>
  );
}

export { TIME_OPTIONS };
