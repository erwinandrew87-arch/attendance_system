import React, { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Building2, Calendar, Clock, Users, ArrowLeft, CheckCircle2, Sparkles, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export default function PublicRoomBook() {
  const [selectedBranch, setSelectedBranch] = useState<string>("All");
  const [selectedRooms, setSelectedRooms] = useState<number[]>([]);
  const [bookingDate, setBookingDate] = useState<string>("");
  const [startTime, setStartTime] = useState<string>("09:00");
  const [endTime, setEndTime] = useState<string>("12:00");
  const [applicantName, setApplicantName] = useState<string>("");
  const [applicantPhone, setApplicantPhone] = useState<string>("");
  const [telegramId, setTelegramId] = useState<string>("");
  const [purpose, setPurpose] = useState<string>("");
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);
  const [successCode, setSuccessCode] = useState<string | null>(null);

  const roomsQuery = trpc.roomBooking.listCatalogs.useQuery();
  const seedMutation = trpc.roomBooking.seedCatalogs.useMutation({
    onSuccess: () => roomsQuery.refetch(),
  });
  const seedAttemptedRef = useRef(false);

  useEffect(() => {
    if (!seedAttemptedRef.current && roomsQuery.data && roomsQuery.data.length === 0 && !seedMutation.isPending) {
      seedAttemptedRef.current = true;
      seedMutation.mutate();
    }
  }, [roomsQuery.data, seedMutation]);

  const rooms = roomsQuery.data ?? [];
  const filteredRooms = selectedBranch === "All" ? rooms : rooms.filter((r) => r.branch === selectedBranch);

  const createBookingMutation = trpc.roomBooking.createBooking.useMutation({
    onSuccess: (data: any) => {
      setConflictNotice(null);
      setSuccessCode(data.bookingCode);
      toast.success("Pemesanan ruangan berhasil diajukan!");
    },
    onError: (err: any) => {
      if (err.message.includes("sudah dibooking") || err.message.includes("bentrok")) {
        setConflictNotice("Maaf anda tidak dapat melakukan pengajuan penggunaan ruangan di karenakan ruangan tidak tersedia");
      } else {
        toast.error(err.message);
      }
    },
  });

  const toggleRoom = (id: number) => {
    setSelectedRooms((prev) => (prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setConflictNotice(null);
    if (selectedRooms.length === 0) {
      toast.error("Pilih setidaknya satu ruangan.");
      return;
    }
    if (!bookingDate) {
      toast.error("Pilih tanggal peminjaman.");
      return;
    }
    if (!applicantName || !applicantPhone) {
      toast.error("Nama dan No. WhatsApp wajib diisi.");
      return;
    }
    createBookingMutation.mutate({
      roomIds: selectedRooms,
      bookingDate,
      startTime,
      endTime,
      applicantName,
      applicantPhone,
      telegramId: telegramId || undefined,
      purpose,
    });
  };

  return (
    <div className="min-h-screen bg-[#f8f4eb] text-slate-900">
      <header className="border-b border-amber-100 bg-white/80 px-6 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-amber-800 hover:underline">
            <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
          </Link>
          <span className="text-xs font-medium text-amber-700">Puri Intergen Church · Peminjaman Ruangan</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10">
        <div className="mb-8 text-center">
          <Badge className="mb-3 bg-amber-100 text-amber-900 border-amber-200">Portal Publik</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950">Formulir Pengajuan Peminjaman Ruangan</h1>
          <p className="mt-2 text-sm text-slate-600">Pilih satu atau beberapa ruangan di cabang Puri, HOB, atau LOT sesuai kebutuhan pelayanan Anda.</p>
        </div>

        {successCode ? (
          <Card className="border-emerald-200 bg-emerald-50/70 p-8 text-center shadow-lg">
            <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" />
            <h2 className="mt-4 text-2xl font-bold text-emerald-950">Pengajuan Berhasil Dikirim!</h2>
            <p className="mt-2 text-sm text-emerald-800">Simpan Kode Booking Anda untuk memeriksa status persetujuan secara berkala:</p>
            <div className="my-6 inline-block rounded-2xl bg-white px-6 py-3 font-mono text-3xl font-bold tracking-widest text-amber-700 shadow-sm border border-emerald-200">
              {successCode}
            </div>
            <p className="text-xs text-emerald-700">Notifikasi status persetujuan juga akan dikirimkan melalui Telegram jika Anda mengisi ID Telegram.</p>
            <div className="mt-8 flex justify-center gap-4">
              <Button onClick={() => setSuccessCode(null)} className="bg-[#17233d] text-white hover:bg-[#223252]">
                Ajukan Peminjaman Lain
              </Button>
              <Link href="/rooms/check">
                <Button variant="outline" className="border-emerald-300 text-emerald-900 hover:bg-emerald-100">
                  Cek Status Booking
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-8">
            {conflictNotice && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 shadow-sm flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
                <div>
                  <p className="font-semibold">Pemberitahuan Ketersediaan</p>
                  <p className="mt-1">{conflictNotice}</p>
                </div>
              </div>
            )}

            <Card className="border-amber-100 bg-white/90 p-6 shadow-md">
              <CardHeader className="px-0 pt-0 pb-4">
                <CardTitle className="text-lg">1. Pilih Cabang & Ruangan</CardTitle>
                <p className="text-xs text-slate-500">Anda dapat memilih lebih dari satu ruangan untuk acara yang sama.</p>
              </CardHeader>
              <CardContent className="px-0 pb-0">
                <div className="mb-6 flex flex-wrap gap-2">
                  {["All", "Puri", "HOB", "LOT"].map((branch) => (
                    <Button
                      key={branch}
                      type="button"
                      size="sm"
                      variant={selectedBranch === branch ? "default" : "outline"}
                      onClick={() => setSelectedBranch(branch)}
                      className={selectedBranch === branch ? "bg-[#17233d] text-white" : "border-amber-200 text-slate-700"}
                    >
                      {branch === "All" ? "Semua Cabang" : `Cabang ${branch}`}
                    </Button>
                  ))}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredRooms.map((room) => {
                    const isSelected = selectedRooms.includes(room.id);
                    return (
                      <div
                        key={room.id}
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest("button") || (e.target as HTMLElement).closest("input")) return;
                          toggleRoom(room.id);
                        }}
                        className={`cursor-pointer rounded-2xl border p-4 transition ${isSelected ? "border-amber-600 bg-amber-50/70 shadow-sm" : "border-slate-200 bg-white hover:border-amber-300"}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <Badge className="mb-2 bg-amber-100 text-amber-900 border-amber-200">Cabang {room.branch}</Badge>
                            <h3 className="font-semibold text-slate-900">{room.roomName}</h3>
                          </div>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleRoom(room.id)}
                            className="mt-1 text-amber-700"
                          />
                        </div>
                        <p className="mt-2 text-xs text-slate-500 line-clamp-2">{room.description || "Tidak ada deskripsi."}</p>
                        <div className="mt-4 flex items-center justify-between text-xs text-slate-600 border-t border-slate-100 pt-3">
                          <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5 text-amber-700" />Kapasitas: {room.capacity} orang</span>
                          <span className="font-mono font-medium text-amber-800">ID: R-{room.id}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="border-amber-100 bg-white/90 p-6 shadow-md">
              <CardHeader className="px-0 pt-0 pb-4">
                <CardTitle className="text-lg">2. Jadwal Peminjaman</CardTitle>
                <p className="text-xs text-slate-500">Sistem otomatis memeriksa bentrok jadwal dengan peminjaman yang sudah disetujui atau pending.</p>
              </CardHeader>
              <CardContent className="px-0 pb-0 grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Tanggal Peminjaman *</Label>
                  <Input type="date" value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} required className="border-slate-200" />
                </div>
                <div className="space-y-2">
                  <Label>Jam Mulai *</Label>
                  <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required className="border-slate-200" />
                </div>
                <div className="space-y-2">
                  <Label>Jam Selesai *</Label>
                  <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required className="border-slate-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-amber-100 bg-white/90 p-6 shadow-md">
              <CardHeader className="px-0 pt-0 pb-4">
                <CardTitle className="text-lg">3. Informasi Pemohon & Keperluan</CardTitle>
              </CardHeader>
              <CardContent className="px-0 pb-0 space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label>Nama Lengkap / PIC *</Label>
                    <Input placeholder="Nama pemohon" value={applicantName} onChange={(e) => setApplicantName(e.target.value)} required className="border-slate-200" />
                  </div>
                  <div className="space-y-2">
                    <Label>No. WhatsApp *</Label>
                    <Input placeholder="08xxxxxxxxxx" value={applicantPhone} onChange={(e) => setApplicantPhone(e.target.value)} required className="border-slate-200" />
                  </div>
                  <div className="space-y-2">
                    <Label>ID Telegram (Opsional)</Label>
                    <Input placeholder="Contoh: @username / 12345678" value={telegramId} onChange={(e) => setTelegramId(e.target.value)} className="border-slate-200" />
                    <p className="text-[11px] text-slate-400">Diisi jika ingin menerima pengingat/notifikasi otomatis via Telegram.</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Keperluan / Nama Kegiatan *</Label>
                  <Textarea placeholder="Contoh: Rapat Koordinasi Panitia Natal 2026" value={purpose} onChange={(e) => setPurpose(e.target.value)} required className="border-slate-200" />
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end gap-4">
              <Button type="submit" disabled={createBookingMutation.isPending} className="bg-[#17233d] px-8 py-3 text-white hover:bg-[#223252]">
                {createBookingMutation.isPending ? "Memproses..." : "Ajukan Peminjaman Ruangan"}
              </Button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
