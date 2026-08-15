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
import { Building2, Calendar, Clock, Users, ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import { toast } from "sonner";

export default function PublicRoomBook() {
  const [selectedBranch, setSelectedBranch] = useState<string>("All");
  const [selectedRooms, setSelectedRooms] = useState<number[]>([]);
  const [applicantName, setApplicantName] = useState("");
  const [applicantEmail, setApplicantEmail] = useState("");
  const [telegramId, setTelegramId] = useState("");
  const [applicantPhone, setApplicantPhone] = useState("");
  const [organization, setOrganization] = useState("");
  const [eventPurpose, setEventPurpose] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("12:00");

  const [bookingResultCode, setBookingResultCode] = useState<string | null>(null);

  const utils = trpc.useUtils();
  const { data: rooms = [], isLoading } = trpc.roomBooking.listCatalogs.useQuery();
  const seedMutation = trpc.roomBooking.seedDefaultRooms.useMutation({
    onSuccess: () => utils.roomBooking.listCatalogs.invalidate(),
  });
  const seedAttemptedRef = useRef(false);

  const createBookingMutation = trpc.roomBooking.createBooking.useMutation({
    onSuccess: (res) => {
      setBookingResultCode(res.bookingCode);
      toast.success("Pemesanan ruangan berhasil diajukan!");
    },
    onError: (err) => {
      toast.error("Gagal mengajukan pemesanan: " + err.message);
    },
  });

  useEffect(() => {
    if (seedAttemptedRef.current) return;
    if (!isLoading && rooms.length === 0 && !seedMutation.isPending) {
      seedAttemptedRef.current = true;
      seedMutation.mutate();
    }
  }, [rooms.length, isLoading]);

  const filteredRooms = selectedBranch === "All" 
    ? rooms 
    : rooms.filter((r) => r.branch === selectedBranch);

  const toggleRoomSelection = (id: number) => {
    setSelectedRooms((prev) =>
      prev.includes(id) ? prev.filter((rId) => rId !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRooms.length === 0) {
      toast.error("Pilih minimal 1 ruangan yang ingin dipinjam.");
      return;
    }
    if (!applicantName || !applicantPhone || !eventPurpose || !eventDate) {
      toast.error("Mohon lengkapi nama, nomor telepon, keperluan, dan jadwal kegiatan.");
      return;
    }
    if (endTime <= startTime) {
      toast.error("Jam selesai harus lebih besar dari jam mulai.");
      return;
    }

    createBookingMutation.mutate({
      applicantName,
      applicantEmail: applicantEmail || undefined,
      applicantPhone,
      telegramId: telegramId || undefined,
      organization,
      eventPurpose,
      eventDate,
      startTime,
      endTime,
      roomIds: selectedRooms,
    });
  };

  if (bookingResultCode) {
    return (
      <div className="min-h-screen bg-[#fffdf8] px-4 py-12">
        <div className="mx-auto max-w-xl text-center">
          <div className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-inner">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">Pengajuan Berhasil Dikirim!</h1>
          <p className="mt-2 text-slate-600">
            Peminjaman ruangan Anda telah masuk ke sistem dan sedang menunggu persetujuan Admin/Atasan.
          </p>

          <Card className="mt-8 border-amber-300 bg-white shadow-lg">
            <CardHeader>
              <CardTitle className="text-lg text-amber-800">Kode Booking Anda</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl bg-amber-50 p-4 text-2xl font-mono font-bold tracking-wider text-slate-900">
                {bookingResultCode}
              </div>
              <p className="text-xs text-slate-500">
                Simpan kode ini untuk mengecek status persetujuan secara berkala melalui menu Cek Status Booking.
              </p>
              <div className="flex justify-center gap-4 pt-4">
                <Link href="/rooms/check">
                  <Button className="bg-amber-600 text-white hover:bg-amber-700">
                    Cek Status Booking
                  </Button>
                </Link>
                <Link href="/">
                  <Button variant="outline" className="border-slate-300">
                    Kembali ke Beranda
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fffdf8] pb-16">
      {/* Header */}
      <header className="border-b border-amber-200 bg-white/80 px-6 py-6 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="sm" className="gap-2 text-slate-600">
                <ArrowLeft className="h-4 w-4" />
                Beranda
              </Button>
            </Link>
            <span className="text-slate-300">|</span>
            <h1 className="text-lg font-bold text-slate-900">Formulir Peminjaman Ruangan Gereja</h1>
          </div>
          <Link href="/rooms/check">
            <Button variant="outline" size="sm" className="border-amber-300 bg-amber-50/50 text-amber-900 hover:bg-amber-100">
              Cek Status dengan Kode Booking
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Form */}
      <main className="mx-auto max-w-6xl px-4 py-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Step 1: Pilih Ruangan */}
          <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-md">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-slate-900">1. Pilih Ruangan yang Dipinjam</h2>
                <p className="text-sm text-slate-500">Anda dapat memilih lebih dari satu ruangan untuk kegiatan yang sama.</p>
              </div>
              {/* Branch Filter */}
              <div className="flex gap-2">
                {["All", "Puri", "HOB", "LOT"].map((b) => (
                  <Button
                    key={b}
                    type="button"
                    size="sm"
                    variant={selectedBranch === b ? "default" : "outline"}
                    className={selectedBranch === b ? "bg-[#17233d] text-white" : "border-slate-200 text-slate-700"}
                    onClick={() => setSelectedBranch(b)}
                  >
                    {b === "All" ? "Semua Cabang" : `Cabang ${b}`}
                  </Button>
                ))}
              </div>
            </div>

            {/* Room Grid */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRooms.map((room) => {
                const isChecked = selectedRooms.includes(room.id);
                return (
                  <div
                    key={room.id}
                    onClick={(e) => {
                      // Prevent triggering twice if clicked directly on checkbox label/input
                      if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input')) return;
                      toggleRoomSelection(room.id);
                    }}
                    className={`cursor-pointer rounded-xl border p-4 transition-all ${
                      isChecked
                        ? "border-amber-600 bg-amber-50/60 shadow-sm ring-2 ring-amber-600/20"
                        : "border-slate-200 bg-white hover:border-amber-300 hover:bg-slate-50/50"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={() => toggleRoomSelection(room.id)}
                          className="mt-0.5"
                        />
                        <div>
                          <h3 className="font-bold text-slate-900">{room.roomName}</h3>
                          <p className="text-xs text-slate-500">{room.description || "Ruangan serbaguna"}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="border-amber-200 bg-white text-xs font-semibold text-amber-800">
                        {room.branch}
                      </Badge>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                        <Users className="h-3.5 w-3.5 text-amber-600" />
                        Kapasitas: {room.capacity} orang
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {selectedRooms.length > 0 && (
              <div className="mt-6 rounded-xl bg-amber-50/80 p-3 text-sm font-medium text-amber-900 border border-amber-200">
                ✨ {selectedRooms.length} ruangan terpilih untuk peminjaman.
              </div>
            )}
          </div>

          {/* Step 2: Detail Pemohon & Kegiatan */}
          <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-md">
            <h2 className="text-xl font-bold text-slate-900">2. Informasi Pemohon & Kegiatan</h2>
            <p className="text-sm text-slate-500 mb-6">Isi data diri dan detail jadwal penggunaan ruangan.</p>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="applicantName">Nama Pemohon / Penanggung Jawab *</Label>
                <Input
                  id="applicantName"
                  placeholder="Contoh: Bpk. Yohanes / Tim Pemuda"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="organization">Nama Organisasi / Komunitas / Departemen</Label>
                <Input
                  id="organization"
                  placeholder="Contoh: Komisi Pemuda / Umum"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="applicantEmail">Email Kontak <span className="font-normal text-slate-400">(opsional)</span></Label>
                <Input
                  id="applicantEmail"
                  type="email"
                  placeholder="email@domain.com"
                  value={applicantEmail}
                  onChange={(e) => setApplicantEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="applicantPhone">Nomor WhatsApp / Telepon *</Label>
                <Input
                  id="applicantPhone"
                  placeholder="08123456789"
                  value={applicantPhone}
                  onChange={(e) => setApplicantPhone(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="telegramId">ID Telegram <span className="font-normal text-slate-400">(opsional)</span></Label>
                <Input
                  id="telegramId"
                  placeholder="@username atau chat ID"
                  value={telegramId}
                  onChange={(e) => setTelegramId(e.target.value)}
                />
                <p className="text-xs leading-relaxed text-slate-500">Untuk keperluan reminder, diharapkan mengisi ID Telegram. Notifikasi hanya dapat dikirim jika ID valid dan pengguna sudah memulai chat dengan bot.</p>
              </div>

              <div className="sm:col-span-2 space-y-2">
                <Label htmlFor="eventPurpose">Keperluan / Nama Kegiatan *</Label>
                <Textarea
                  id="eventPurpose"
                  placeholder="Jelaskan secara ringkas kegiatan yang akan dilaksanakan di ruangan tersebut..."
                  value={eventPurpose}
                  onChange={(e) => setEventPurpose(e.target.value)}
                  rows={3}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="eventDate">Tanggal Kegiatan *</Label>
                <Input
                  id="eventDate"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startTime">Jam Mulai *</Label>
                  <Input
                    id="startTime"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endTime">Jam Selesai *</Label>
                  <Input
                    id="endTime"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>
              <p className="sm:col-span-2 -mt-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-500">Sistem akan memeriksa otomatis apakah ruangan yang dipilih sudah memiliki booking Pending atau Disetujui pada tanggal dan jam yang sama. Jika bentrok, pengajuan tidak dapat dikirim.</p>
            </div>

            <div className="mt-8 flex justify-end">
              <Button
                type="submit"
                disabled={createBookingMutation.isPending || selectedRooms.length === 0}
                className="bg-[#17233d] px-8 py-6 text-base font-medium text-white shadow-md hover:bg-[#223252]"
              >
                {createBookingMutation.isPending ? "Mengirim Pengajuan..." : "Ajukan Peminjaman Ruangan"}
              </Button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
