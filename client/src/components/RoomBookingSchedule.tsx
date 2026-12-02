import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { getRoomBookingDisplay, type RoomBookingDisplayRecord } from "@/lib/roomBookingDisplay";

export const ROOM_BOOKING_COLUMNS = [
  "Kode Pemohon",
  "Nama Kegiatan & Ruangan",
  "Keperluan",
  "Waktu & Tanggal",
  "Status",
  "Aksi",
] as const;

const statusStyles: Record<string, string> = {
  Pending: "border-amber-200 bg-amber-50 text-amber-800",
  Disetujui: "border-emerald-200 bg-emerald-50 text-emerald-800",
  Ditolak: "border-rose-200 bg-rose-50 text-rose-800",
  Batal: "border-slate-200 bg-slate-100 text-slate-700",
};

export type RoomBookingScheduleProps<T extends RoomBookingDisplayRecord> = {
  bookings: readonly T[];
  isLoading?: boolean;
  errorMessage?: string;
  emptyMessage?: string;
  renderActions?: (booking: T) => ReactNode;
  renderCodeExtras?: (booking: T) => ReactNode;
};

/** Display only: action permissions and mutations remain with the calling portal. */
export function RoomBookingSchedule<T extends RoomBookingDisplayRecord>({
  bookings,
  isLoading = false,
  errorMessage,
  emptyMessage = "Tidak ada pemesanan yang sesuai dengan filter saat ini.",
  renderActions,
  renderCodeExtras,
}: RoomBookingScheduleProps<T>) {
  const [detailBooking, setDetailBooking] = useState<T | null>(null);

  const fields = (booking: T): ReactNode[] => {
    const display = getRoomBookingDisplay(booking);
    return [
      <div className="space-y-1" key="code">
        <p className="font-mono text-xs font-bold text-amber-800 [overflow-wrap:anywhere]">{display.code}</p>
        {booking.applicantName && <p className="font-semibold text-slate-900">{booking.applicantName}</p>}
        {booking.organization && <p className="text-xs text-slate-500">{booking.organization}</p>}
        {renderCodeExtras?.(booking)}
      </div>,
      <div className="space-y-2" key="event">
        <p className="font-semibold leading-6 text-slate-900">{display.title}</p>
        <div className="flex flex-wrap gap-1.5">
          {display.rooms.length ? display.rooms.map((room, index) => (
            <Badge key={`${room}-${index}`} variant="outline" className="max-w-full whitespace-normal border-amber-200 bg-amber-50/70 text-left text-xs font-medium leading-5 text-amber-900">{room}</Badge>
          )) : <span className="text-xs text-slate-500">Ruangan belum tercatat</span>}
        </div>
      </div>,
      <p key="purpose" className="whitespace-pre-wrap text-sm leading-6 text-slate-600">{display.details || "Tidak ada detail keperluan tambahan."}</p>,
      <div className="space-y-1 text-xs" key="schedule">
        <p className="font-semibold text-slate-900">{display.date}</p>
        <p className="font-medium text-slate-700">{display.time}</p>
      </div>,
      <div className="space-y-2" key="status">
        <Badge className={`whitespace-normal ${statusStyles[display.status] || "border-slate-200 bg-slate-50 text-slate-700"}`}>{display.status}</Badge>
        {booking.adminNotes && <p className="whitespace-pre-wrap text-xs leading-5 text-slate-500"><span className="font-semibold">Catatan pengelola:</span> {booking.adminNotes}</p>}
      </div>,
      <div key="actions" className="flex flex-wrap items-center gap-2 [&_button]:h-auto [&_button]:min-h-8 [&_button]:max-w-full [&_button]:whitespace-normal [&_button]:py-1.5 [&_button]:text-left">
        {renderActions ? renderActions(booking) : (
          <Button type="button" variant="outline" size="sm" className="border-amber-200 bg-white text-xs text-amber-900 hover:bg-amber-50" aria-label={`Lihat detail ${display.code}`} onClick={() => setDetailBooking(booking)}>Detail</Button>
        )}
      </div>,
    ];
  };

  if (isLoading || errorMessage || bookings.length === 0) {
    return <div role={errorMessage ? "alert" : "status"} className={`px-5 py-10 text-center text-sm ${errorMessage ? "text-rose-700" : "text-slate-500"}`}>{isLoading ? "Memuat pemesanan ruangan..." : errorMessage || emptyMessage}</div>;
  }

  return (
    <>
      <div className="hidden min-w-0 max-w-full overflow-x-auto lg:block" data-room-booking-view="table">
        <table className="w-full min-w-[1000px] table-fixed text-left text-sm">
          <caption className="sr-only">Daftar pemesanan dan jadwal penggunaan ruangan</caption>
          <colgroup><col className="w-[16%]" /><col className="w-[23%]" /><col className="w-[21%]" /><col className="w-[14%]" /><col className="w-[12%]" /><col className="w-[14%]" /></colgroup>
          <thead className="bg-[#17233d] text-white">
            <tr>{ROOM_BOOKING_COLUMNS.map((column) => <th key={column} scope="col" className="px-4 py-4 text-xs font-semibold leading-5">{column}</th>)}</tr>
          </thead>
          <tbody className="divide-y-2 divide-slate-200">
            {bookings.map((booking) => <tr key={booking.id} className="bg-white transition-colors hover:bg-amber-50/30">{fields(booking).map((field, index) => <td key={ROOM_BOOKING_COLUMNS[index]} className="px-4 py-5 align-top [overflow-wrap:anywhere]">{field}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
      <div className="space-y-4 p-3 sm:p-4 lg:hidden" data-room-booking-view="cards">
        {bookings.map((booking) => <article key={booking.id} aria-label={`Pemesanan ${getRoomBookingDisplay(booking).code}`} className="overflow-hidden rounded-xl border-2 border-slate-200 bg-white shadow-sm">
          <dl className="divide-y divide-slate-100">{fields(booking).map((field, index) => <div key={ROOM_BOOKING_COLUMNS[index]} className={index === 0 ? "bg-amber-50/50 p-4" : "p-4"}>
            <dt className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">{ROOM_BOOKING_COLUMNS[index]}</dt>
            <dd className="text-sm [overflow-wrap:anywhere]">{field}</dd>
          </div>)}</dl>
        </article>)}
      </div>
      <Dialog open={Boolean(detailBooking)} onOpenChange={(open) => { if (!open) setDetailBooking(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>Detail Penggunaan Ruangan</DialogTitle><DialogDescription>Informasi jadwal pemesanan. Tampilan ini hanya untuk melihat detail.</DialogDescription></DialogHeader>
          {detailBooking && <dl className="grid gap-4 sm:grid-cols-2">{fields(detailBooking).slice(0, 5).map((field, index) => <div key={ROOM_BOOKING_COLUMNS[index]} className="rounded-lg border border-slate-200 p-4">
            <dt className="mb-2 text-xs font-semibold text-slate-500">{ROOM_BOOKING_COLUMNS[index]}</dt><dd className="[overflow-wrap:anywhere]">{field}</dd>
          </div>)}</dl>}
          <div className="flex justify-end"><Button type="button" variant="outline" onClick={() => setDetailBooking(null)}>Tutup</Button></div>
        </DialogContent>
      </Dialog>
    </>
  );
}
