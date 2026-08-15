import { useState, useEffect, useRef } from "react";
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
  const [eventDate, setEventDate] = useState<string>("");
  const [startTime, setStartTime] = useState<string>("09:00");
  const [endTime, setEndTime] = useState<string>("12:00");
  const [applicantName, setApplicantName] = useState<string>("");
  const [applicantPhone, setApplicantPhone] = useState<string>("");
  const [telegramId, setTelegramId] = useState<string>("");
  const [purpose, setPurpose] = useState<string>("");
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);
  const [successCode, setSuccessCode] = useState<string | null>(null);

  const roomsQuery = trpc.roomBooking.listCatalogs.useQuery();
  const createBookingMutation = trpc.roomBooking.createBooking.useMutation({
    onSuccess: (data) => {
      setSuccessCode(data.bookingCode);
      setConflictNotice(null);
      toast.success("Pemesanan ruangan berhasil diajukan!");
    },
    onError: (err) => {
      if (err.message.includes("sudah dibooking") || err.message.includes("bentrok") || err.message.includes("tidak tersedia")) {
        setConflictNotice("Maaf, Anda tidak dapat melakukan pengajuan penggunaan ruangan dikarenakan ruangan tidak tersedia.");
      } else {
        setConflictNotice(err.message);
      }
    },
  });

  const rooms = roomsQuery.data ?? [];

  const toggleRoomSelection = (id: number) => {
    setSelectedRooms((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setConflictNotice(null);
    if (selectedRooms.length === 0) {
      toast.error("Pilih minimal satu ruangan.");
      return;
    }
    if (!eventDate) {
      toast.error("Tanggal peminjaman wajib diisi.");
      return;
    }
    if (!applicantName.trim() || !applicantPhone.trim()) {
      toast.error("Nama pemohon dan nomor telepon wajib diisi.");
      return;
    }
    if (!purpose.trim()) {
      toast.error("Keperluan peminjaman wajib diisi.");
      return;
    }

    createBookingMutation.mutate({
      roomIds: selectedRooms,
      eventDate,
      startTime,
      endTime,
      applicantName,
      applicantPhone,
      telegramId: telegramId.trim() || undefined,
      eventPurpose: purpose,
    });
  };

  return (
    <div className="min-h-screen bg-[#fffdf8] font-sans text-slate-800">
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-amber-200/60 bg-[#fffdf8]/90 px-4 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3">
          <Link href="/">
            <Button variant="ghost" size="sm" className="gap-2 text-slate-700 hover:bg-amber-100/50">
              <ArrowLeft className="h-4 w-4" /> Kembali
            </Button>
          </Link>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17233d] text-amber-400">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900">Pemesanan Ruangan Gereja</h1>
            <p className="text-[11px] font-medium text-amber-800">Puri Intergen Church</p>
          </div>
        </div>
        <div>
          <Link href="/rooms/check">
            <Button variant="outline" size="sm" className="border-amber-300 text-amber-900 hover:bg-amber-50">
              Cek Status Booking
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        {successCode ? (
          <Card className="border-emerald-200 bg-emerald-50/70 p-8 text-center shadow-lg">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-slate-900">Pengajuan Pemesanan Berhasil!</h2>
            <p className="mt-2 text-sm text-slate-600">
              Permohonan Anda telah masuk ke sistem dan sedang menunggu persetujuan Admin/PIC. Simpan kode booking Anda:
            </p>
            <div className="mx-auto mt-4 inline-block rounded-2xl bg-white px-6 py-3 border border-emerald-200 shadow-sm">
              <span className="text-xs uppercase tracking-wider text-slate-400">Kode Booking Anda</span>
              <p className="text-2xl font-black text-emerald-700">{successCode}</p>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Jika Anda mengisi ID Telegram, notifikasi persetujuan akan dikirimkan otomatis melalui bot Telegram gereja.
            </p>
            <div className="mt-6 flex justify-center gap-4">
              <Button onClick={() => window.location.reload()} className="bg-[#17233d] text-white hover:bg-[#223252]">
                Buat Pemesanan Lain
              </Button>
              <Link href="/rooms/check">
                <Button variant="outline" className="border-slate-300">Cek Status</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/80 to-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <Sparkles className="h-6 w-6 text-amber-600" />
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Formulir Peminjaman Ruangan</h2>
                  <p className="text-xs text-slate-600">Pilih cabang, ruangan yang diinginkan (bisa lebih dari satu), waktu, dan isi keperluan acara.</p>
                </div>
              </div>
            </div>

            {conflictNotice && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900 shadow-sm flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-sm font-medium">{conflictNotice}</div>
              </div>
            )}

            <Card className="border-amber-100 bg-white shadow-sm">
              <CardHeader><CardTitle className="text-base text-slate-900">1. Pilih Cabang & Ruangan</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {["All", "Puri", "HOB", "LOT"].map((b) => (
                    <Button
                      key={b}
                      type="button"
                      variant={selectedBranch === b ? "default" : "outline"}
                      onClick={() => setSelectedBranch(b)}
                      className={selectedBranch === b ? "bg-[#17233d] text-white" : "border-slate-200 text-slate-700"}
                    >
                      {b === "All" ? "Semua Cabang" : `Cabang ${b}`}
                    </Button>
                  ))}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {rooms
                    .filter((r) => selectedBranch === "All" || r.branch === selectedBranch)
                    .map((room) => {
                      const isSelected = selectedRooms.includes(room.id);
                      return (
                        <div
                          key={room.id}
                          onClick={() => toggleRoomSelection(room.id)}
                          className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                            isSelected ? "border-amber-600 bg-amber-50/60 shadow-md ring-2 ring-amber-500/20" : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <Badge className="border-amber-200 bg-amber-100 text-amber-900">{room.branch}</Badge>
                              <h3 className="mt-2 font-bold text-slate-900">{room.roomName}</h3>
                              <p className="mt-1 text-xs text-slate-500">Kapasitas: {room.capacity} orang</p>
                              {room.description && <p className="mt-1 text-xs text-slate-600">{room.description}</p>}
                            </div>
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => toggleRoomSelection(room.id)}
                              className="h-5 w-5 rounded-md"
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>

            <Card className="border-amber-100 bg-white shadow-sm">
              <CardHeader><CardTitle className="text-base text-slate-900">2. Tanggal & Waktu Penggunaan</CardTitle></CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Tanggal Acara *</Label>
                  <Input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="h-11 border-slate-200"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Jam Mulai *</Label>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="h-11 border-slate-200"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Jam Selesai *</Label>
                  <Input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="h-11 border-slate-200"
                    required
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-amber-100 bg-white shadow-sm">
              <CardHeader><CardTitle className="text-base text-slate-900">3. Data Pemohon & Keperluan</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Nama Pemohon / PIC *</Label>
                    <Input
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      placeholder="Contoh: Pdt. Budi Santoso"
                      className="h-11 border-slate-200"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Nomor WhatsApp / HP *</Label>
                    <Input
                      value={applicantPhone}
                      onChange={(e) => setApplicantPhone(e.target.value)}
                      placeholder="Contoh: 08123456789"
                      className="h-11 border-slate-200"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>ID Telegram (Opsional untuk Reminder & Notifikasi)</Label>
                  <Input
                    value={telegramId}
                    onChange={(e) => setTelegramId(e.target.value)}
                    placeholder="Contoh: @budi_santoso atau chat ID numerik"
                    className="h-11 border-slate-200"
                  />
                  <p className="text-[11px] text-slate-500">
                    Jika diisi, bot Telegram akan otomatis mengirimkan pemberitahuan saat status persetujuan berubah.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Keperluan / Nama Kegiatan *</Label>
                  <Textarea
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="Jelaskan jenis kegiatan atau acara yang akan diselenggarakan..."
                    className="min-h-24 w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none"
                    required
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end gap-4">
              <Button
                type="submit"
                disabled={createBookingMutation.isPending}
                className="h-12 px-8 bg-[#17233d] text-base font-semibold text-white hover:bg-[#223252]"
              >
                {createBookingMutation.isPending ? "Mengirim Pengajuan..." : "Ajukan Peminjaman Ruangan"}
              </Button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
