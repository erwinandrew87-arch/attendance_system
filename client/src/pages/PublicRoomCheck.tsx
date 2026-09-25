import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/BrandLogo";
import { getRoomBookingDetails, getRoomBookingEventLabel } from "@/lib/roomBookingDisplay";
import { Search, ArrowLeft, Calendar, Clock, Building2, User, Phone, CheckCircle2, XCircle, AlertCircle, Ban } from "lucide-react";

export default function PublicRoomCheck() {
  const [inputCode, setInputCode] = useState("");
  const [searchCode, setSearchCode] = useState("");

  const { data: booking, isLoading, error } = trpc.roomBooking.getByCode.useQuery(
    { bookingCode: searchCode },
    { enabled: Boolean(searchCode) }
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCode.trim()) return;
    setSearchCode(inputCode.trim().toUpperCase());
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_right,_rgba(253,230,138,0.32),_transparent_34%),linear-gradient(135deg,_#fffdf8_0%,_#f7f8fc_100%)] pb-16 text-slate-800">
      {/* Header */}
      <header className="border-b border-amber-200/70 bg-[#fffdf8]/90 px-4 py-3 shadow-sm backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" className="flex shrink-0 items-center gap-2 rounded-xl border border-amber-200 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-amber-50 hover:text-slate-950">
              <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Beranda</span><span className="sm:hidden">Kembali</span>
            </Link>
            <div className="hidden h-8 w-px bg-amber-200 sm:block" />
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-100 bg-white/90 p-1.5 shadow-sm">
                <BrandLogo className="h-full w-full" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-700 sm:text-xs">Puri Intergen Church Work Force</p>
                <h1 className="truncate text-sm font-semibold tracking-tight text-slate-950 sm:text-base">Cek Status Peminjaman Ruangan</h1>
              </div>
            </div>
          </div>
          <Link href="/rooms/book" className="shrink-0">
            <Button size="sm" className="bg-[#17233d] text-amber-100 shadow-sm hover:bg-[#223252]">
              <span className="hidden sm:inline">Formulir Peminjaman Baru</span><span className="sm:hidden">Booking Baru</span>
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          <Card className="border-amber-200/70 bg-white/90 shadow-md shadow-slate-900/5 backdrop-blur-sm">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold tracking-tight text-slate-950">Masukkan Kode Booking Anda</CardTitle>
            <p className="text-sm text-slate-500">
              Kode booking diberikan saat Anda berhasil mengajukan peminjaman ruangan.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="flex gap-3 max-w-lg mx-auto">
              <Input
                placeholder="Contoh: RB-2026-ABC12"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                className="uppercase font-mono tracking-wide"
                required
              />
              <Button type="submit" className="bg-[#17233d] text-amber-100 shadow-sm hover:bg-[#223252]">
                <Search className="h-4 w-4 mr-2" />
                Cek Status
              </Button>
            </form>

            {isLoading && (
              <div className="mt-8 text-center text-slate-500">Memeriksa status booking...</div>
            )}

            {error && (
              <div className="mt-8 rounded-xl bg-red-50 p-4 text-center text-sm text-red-700 border border-red-200">
                Kode booking tidak ditemukan atau terjadi kesalahan. Periksa kembali kode Anda.
              </div>
            )}

            {booking && (
              <div className="mt-8 space-y-6 border-t border-slate-100 pt-6">
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm sm:flex-row sm:items-center">
                  <div>
                    <span className="text-xs font-semibold text-amber-800 uppercase tracking-wider">Kode Booking</span>
                    <div className="text-xl font-mono font-bold text-slate-900">{booking.bookingCode}</div>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-amber-800 uppercase tracking-wider">Status Pengajuan</span>
                    <div className="mt-1">
                      {booking.status === "Disetujui" && (
                        <Badge className="bg-emerald-600 text-white gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Disetujui
                        </Badge>
                      )}
                      {booking.status === "Ditolak" && (
                        <Badge className="bg-red-600 text-white gap-1">
                          <XCircle className="h-3.5 w-3.5" /> Ditolak
                        </Badge>
                      )}
                      {booking.status === "Pending" && (
                        <Badge className="bg-amber-500 text-white gap-1">
                          <AlertCircle className="h-3.5 w-3.5" /> Menunggu Persetujuan Admin
                        </Badge>
                      )}
                      {booking.status === "Batal" && (
                        <Badge className="bg-slate-700 text-white gap-1">
                          <Ban className="h-3.5 w-3.5" /> Dibatalkan Admin
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 shadow-sm">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Informasi Pemohon</span>
                    <div className="mt-2 space-y-2 text-sm text-slate-700">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-amber-600" />
                        <span className="font-medium text-slate-900">{booking.applicantName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-amber-600" />
                        <span>{booking.applicantPhone}</span>
                      </div>
                      {booking.organization && (
                        <div className="text-xs text-slate-500">Organisasi: {booking.organization}</div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 shadow-sm">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Jadwal & Keperluan</span>
                      <div className="mt-2 space-y-2 text-sm text-slate-700">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-amber-600" />
                          <span>{booking.eventDate}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-amber-600" />
                          <span>{booking.startTime} - {booking.endTime}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                          <span>{booking.rooms?.map((room: any) => `${room.roomName} (${room.branch})`).join(", ") || "Ruangan belum tercatat"}</span>
                        </div>
                        <div className="text-sm font-semibold text-slate-900">Nama Kegiatan: {getRoomBookingEventLabel(booking.eventTitle, booking.eventPurpose)}</div>
                        {getRoomBookingDetails(booking.eventDetails, booking.eventPurpose, booking.eventTitle) && <div className="text-xs text-slate-500">Detail Keperluan: {getRoomBookingDetails(booking.eventDetails, booking.eventPurpose, booking.eventTitle)}</div>}
                        {booking.adminNotes && <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Catatan Admin: {booking.adminNotes}</div>}
                      </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
