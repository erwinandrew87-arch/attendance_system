import { useState, useEffect, useRef, type FormEvent } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Users, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/BrandLogo";
import { getTodayDateInputValue } from "@/lib/dateDefaults";

export default function PublicRoomBook() {
  const [selectedBranch, setSelectedBranch] = useState<string>("All");
  const [selectedRoomIds, setSelectedRoomIds] = useState<number[]>([]);
  const [date, setDate] = useState<string>(() => getTodayDateInputValue());
  const [startTime, setStartTime] = useState<string>("09:00");
  const [endTime, setEndTime] = useState<string>("12:00");
  const [applicantName, setApplicantName] = useState<string>("");
  const [applicantPhone, setApplicantPhone] = useState<string>("");
  const [eventTitle, setEventTitle] = useState<string>("");
  const [eventDetails, setEventDetails] = useState<string>("");
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);

  const roomsQuery = trpc.roomBooking.listCatalogs.useQuery();
  const rooms = roomsQuery.data ?? [];
  const seedMutation = trpc.roomBooking.seedDefaultRooms.useMutation();
  const seedAttemptedRef = useRef(false);

  useEffect(() => {
    if (roomsQuery.isSuccess && rooms.length === 0 && !seedAttemptedRef.current) {
      seedAttemptedRef.current = true;
      seedMutation.mutate(undefined, {
        onSuccess: () => {
          roomsQuery.refetch();
        },
      });
    }
  }, [roomsQuery.isSuccess, rooms.length]);

  const createBookingMutation = trpc.roomBooking.createBooking.useMutation({
    onSuccess: (data: any) => {
      setConflictNotice(null);
      toast.success(`Booking berhasil diajukan! Kode: ${data.bookingCode}`);
      setTimeout(() => {
        window.location.href = `/rooms/check?code=${data.bookingCode}`;
      }, 1500);
    },
    onError: (err) => {
      const msg = err.message || "Gagal mengajukan pemesanan.";
      if (msg.toLowerCase().includes("sudah dibooking") || msg.toLowerCase().includes("bentrok") || msg.toLowerCase().includes("tidak tersedia")) {
        setConflictNotice("Maaf, Anda tidak dapat melakukan pengajuan penggunaan ruangan dikarenakan ruangan tidak tersedia.");
      } else {
        toast.error(msg);
      }
    },
  });

  const toggleRoomSelection = (id: number) => {
    setSelectedRoomIds((prev) =>
      prev.includes(id) ? prev.filter((rId) => rId !== id) : [...prev, id]
    );
  };

  const handleBookSubmit = (e: FormEvent) => {
    e.preventDefault();
    setConflictNotice(null);
    if (selectedRoomIds.length === 0) {
      toast.error("Pilih minimal satu ruangan.");
      return;
    }
    if (!applicantName.trim()) {
      toast.error("Nama pemohon wajib diisi.");
      return;
    }
    if (!applicantPhone.trim()) {
      toast.error("Nomor WhatsApp / Telegram ID wajib diisi.");
      return;
    }
    if (!eventTitle.trim()) {
      toast.error("Nama kegiatan wajib diisi.");
      return;
    }

    createBookingMutation.mutate({
      roomIds: selectedRoomIds,
      eventDate: date,
      startTime,
      endTime,
      applicantName,
      applicantPhone,
      eventTitle,
      eventDetails,
      eventPurpose: eventDetails.trim() || eventTitle.trim(),
    });
  };

  const filteredRooms = selectedBranch === "All" ? rooms : rooms.filter((r) => r.branch === selectedBranch);
  const todayDate = getTodayDateInputValue();

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(253,230,138,0.32),_transparent_34%),linear-gradient(135deg,_#fffdf8_0%,_#f7f8fc_100%)] font-sans text-slate-800">
      <header className="sticky top-0 z-40 border-b border-amber-200/70 bg-[#fffdf8]/90 px-4 py-3 shadow-sm backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-100 bg-white/90 p-1.5 shadow-sm">
              <BrandLogo className="h-full w-full" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-700 sm:text-xs">Puri Intergen Church Work Force</p>
              <h1 className="truncate text-sm font-semibold tracking-tight text-slate-950 sm:text-base">Pemesanan Ruangan Gereja</h1>
            </div>
          </div>
          <Link href="/" className="flex shrink-0 items-center gap-2 rounded-xl border border-amber-200 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-amber-50 hover:text-slate-950 sm:px-4">
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Kembali ke Beranda</span><span className="sm:hidden">Beranda</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-8 text-center">
          <Badge className="mb-3 border border-amber-200 bg-amber-100 text-amber-900 shadow-sm hover:bg-amber-200">Formulir Peminjaman Publik</Badge>
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Pilih Ruangan & Jadwal Ibadah / Kegiatan</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-slate-600">Ajukan penggunaan ruangan di cabang Puri, HOB, maupun LOT. Pilih satu atau beberapa ruangan, lalu tunggu konfirmasi dari pengelola.</p>
        </div>

        {conflictNotice && (
          <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900 shadow-sm flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Pemberitahuan Ketersediaan</p>
              <p className="text-sm mt-0.5">{conflictNotice}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleBookSubmit} className="space-y-8">
          <Card className="border-amber-200/70 bg-white/90 shadow-md shadow-slate-900/5 backdrop-blur-sm">
            <CardHeader><CardTitle className="text-base font-bold text-slate-900">1. Pilih Cabang & Ruangan</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap gap-2">
                {["All", "Puri", "HOB", "LOT"].map((branch) => (
                  <button
                    key={branch}
                    type="button"
                    onClick={() => setSelectedBranch(branch)}
                    className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${selectedBranch === branch ? "bg-[#17233d] text-amber-200 shadow-sm" : "border border-slate-200 bg-white text-slate-600 hover:border-amber-200 hover:bg-amber-50"}`}
                  >
                    {branch === "All" ? "Semua Cabang" : `Cabang ${branch}`}
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredRooms.map((room) => {
                  const isSelected = selectedRoomIds.includes(room.id);
                  return (
                    <div
                      key={room.id}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input')) return;
                        toggleRoomSelection(room.id);
                      }}
                      className={`relative cursor-pointer rounded-2xl border p-4 transition-all ${isSelected ? "border-amber-500 bg-amber-50/60 shadow-md ring-2 ring-amber-400/30" : "border-slate-200 bg-white hover:border-slate-300"}`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge variant="outline" className="text-[10px] text-amber-800">{room.branch}</Badge>
                          <h3 className="mt-2 font-bold text-slate-900">{room.roomName}</h3>
                        </div>
                        <Checkbox checked={isSelected} onCheckedChange={() => toggleRoomSelection(room.id)} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500 line-clamp-2">{room.description || "Kapasitas ruangan memadai untuk kegiatan gereja."}</p>
                      <div className="mt-4 flex items-center justify-between text-xs text-slate-600 border-t border-slate-100 pt-3">
                        <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5 text-amber-700" /> Kapasitas {room.capacity} orang</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-200/70 bg-white/90 shadow-md shadow-slate-900/5 backdrop-blur-sm">
            <CardHeader><CardTitle className="text-base font-bold text-slate-900">2. Tanggal & Waktu Penggunaan</CardTitle></CardHeader>
            <CardContent className="grid gap-6 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Tanggal Peminjaman *</Label>
                <Input type="date" min={todayDate} value={date} onChange={(e) => setDate(e.target.value)} className="h-11 border-slate-200" />
                <p className="text-xs text-slate-500">Tanggal sebelum hari ini tidak tersedia untuk dipilih.</p>
              </div>
              <div className="space-y-2">
                <Label>Jam Mulai *</Label>
                <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="h-11 border-slate-200" />
              </div>
              <div className="space-y-2">
                <Label>Jam Selesai *</Label>
                <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="h-11 border-slate-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-200/70 bg-white/90 shadow-md shadow-slate-900/5 backdrop-blur-sm">
            <CardHeader><CardTitle className="text-base font-bold text-slate-900">3. Informasi Pemohon & Keperluan</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Nama Pemohon / PIC *</Label>
                  <Input value={applicantName} onChange={(e) => setApplicantName(e.target.value)} placeholder="Contoh: Bpk. Andreas" className="h-11 border-slate-200" />
                </div>
                <div className="space-y-2">
                  <Label>No. WhatsApp / Telegram ID * <span className="text-xs text-amber-700">(Untuk Reminder)</span></Label>
                  <Input value={applicantPhone} onChange={(e) => setApplicantPhone(e.target.value)} placeholder="Contoh: 08123456789 atau @username" className="h-11 border-slate-200" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Nama Kegiatan *</Label>
                <Input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="Contoh: Cool Blessing atau GR Woman Conference" className="h-11 border-slate-200" />
              </div>
              <div className="space-y-2">
                <Label>Detail Keperluan <span className="text-xs font-normal text-slate-500">(opsional)</span></Label>
                <Textarea value={eventDetails} onChange={(e) => setEventDetails(e.target.value)} placeholder="Contoh: Menyiapkan alas duduk dan air minum untuk peserta" className="min-h-24 rounded-xl border-slate-200 p-3 text-sm" />
              </div>
              <Button type="submit" disabled={createBookingMutation.isPending} className="h-12 w-full bg-[#17233d] text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#223252] sm:w-auto sm:px-8">
                {createBookingMutation.isPending ? "Mengirim Pengajuan..." : "Ajukan Peminjaman Ruangan"}
              </Button>
            </CardContent>
          </Card>
        </form>
      </main>
    </div>
  );
}
