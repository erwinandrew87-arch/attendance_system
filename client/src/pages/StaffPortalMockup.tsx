import { useState } from "react";
import { Link, useLocation } from "wouter";
import SacredGeometryBackground from "@/components/SacredGeometryBackground";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileText,
  Fingerprint,
  History,
  Home,
  LogIn,
  LogOut,
  Menu,
  MoreHorizontal,
  ShieldCheck,
  Sparkles,
  UserRound,
  WalletCards,
  X,
} from "lucide-react";

const attendanceRows = [
  { date: "Sen, 11 Agu", in: "07:58", out: "17:04", total: "08j 06m", status: "Hadir" },
  { date: "Sel, 12 Agu", in: "08:06", out: "17:11", total: "08j 05m", status: "Hadir" },
  { date: "Rab, 13 Agu", in: "08:02", out: "—", total: "Belum checkout", status: "Perlu perhatian" },
  { date: "Kam, 14 Agu", in: "07:55", out: "17:00", total: "08j 05m", status: "Hadir" },
  { date: "Jum, 15 Agu", in: "08:01", out: "17:06", total: "08j 05m", status: "Hadir" },
];

const weeklyBars = [
  { day: "Sen", height: "76%", label: "8j 06m" },
  { day: "Sel", height: "72%", label: "8j 05m" },
  { day: "Rab", height: "48%", label: "5j 14m" },
  { day: "Kam", height: "73%", label: "8j 05m" },
  { day: "Jum", height: "74%", label: "8j 05m" },
];

function PreviewRibbon({ active }: { active: "login" | "portal" }) {
  return (
    <div className="fixed inset-x-0 top-0 z-50 border-b border-amber-200/80 bg-[#fff9ed]/95 px-4 py-2 text-xs text-slate-600 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-amber-600" />
          <span className="font-medium text-slate-700">UI Mockup Preview</span>
          <span className="hidden text-slate-400 sm:inline">Data contoh — belum terhubung ke autentikasi produksi</span>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-amber-200 bg-white/70 p-0.5">
          <Link href="/mockup/login">
            <span className={`inline-flex cursor-pointer rounded-full px-2.5 py-1 transition ${active === "login" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-amber-50"}`}>Login</span>
          </Link>
          <Link href="/mockup/staff">
            <span className={`inline-flex cursor-pointer rounded-full px-2.5 py-1 transition ${active === "portal" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-amber-50"}`}>Portal Staff</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

function SacredMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`relative flex items-center justify-center rounded-full border border-amber-300/80 bg-amber-50/60 ${compact ? "h-10 w-10" : "h-16 w-16"}`}>
      <div className="absolute inset-[18%] rounded-full border border-amber-400/70" />
      <div className="absolute h-[48%] w-[48%] rotate-45 rounded-[35%] border border-amber-600/80" />
      <div className="h-1.5 w-1.5 rounded-full bg-amber-600" />
    </div>
  );
}

function LoginMockup() {
  const [, setLocation] = useLocation();
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const [accessCode, setAccessCode] = useState("");
  const [showDemoHint, setShowDemoHint] = useState(false);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#fbf5e9] text-slate-900">
      <SacredGeometryBackground />
      <PreviewRibbon active="login" />
      <main className="relative z-10 flex min-h-screen items-center justify-center px-4 pb-10 pt-20">
        <div className="grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-amber-200/80 bg-white/75 shadow-[0_25px_80px_rgba(51,39,20,0.12)] backdrop-blur-md lg:grid-cols-[1.05fr_0.95fr]">
          <section className="relative hidden overflow-hidden bg-[#17233d] p-12 text-white lg:flex lg:flex-col lg:justify-between">
            <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-amber-200/20" />
            <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full border border-amber-200/20" />
            <div className="absolute left-1/2 top-1/2 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-100/10" />
            <div className="relative z-10 flex items-center gap-3">
              <SacredMark />
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-amber-200">Sacred Geometry</p>
                <p className="text-lg font-semibold tracking-wide">Sistem Absensi</p>
              </div>
            </div>
            <div className="relative z-10 max-w-md">
              <p className="mb-5 text-sm uppercase tracking-[0.24em] text-amber-200">Portal Karyawan</p>
              <h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
                Hadir dengan presisi, bekerja dengan tenang.
              </h1>
              <p className="mt-6 max-w-sm text-sm leading-7 text-slate-300">
                Satu ruang sederhana untuk melihat absensi, menjaga saldo cuti, dan mengirim pengajuan kepada tim HR.
              </p>
            </div>
            <div className="relative z-10 flex items-center gap-3 text-xs text-slate-300">
              <ShieldCheck className="h-4 w-4 text-amber-300" />
              <span>Akses personal yang hanya menampilkan data Anda.</span>
            </div>
          </section>

          <section className="flex min-h-[680px] flex-col justify-center p-6 sm:p-10 lg:p-14">
            <div className="mb-10 lg:hidden">
              <div className="mb-5 flex items-center gap-3">
                <SacredMark compact />
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-amber-700">Sacred Geometry</p>
                  <p className="font-semibold text-slate-900">Sistem Absensi</p>
                </div>
              </div>
              <p className="text-sm leading-6 text-slate-600">Portal pribadi untuk absensi dan pengajuan cuti.</p>
            </div>
            <div className="mx-auto w-full max-w-md">
              <div className="mb-8">
                <p className="mb-3 text-sm font-medium text-amber-700">Selamat datang kembali</p>
                <h2 className="text-3xl font-semibold tracking-tight text-slate-950">Masuk ke akun Anda</h2>
                <p className="mt-3 text-sm leading-6 text-slate-500">Gunakan kode akses dari Admin atau masuk dengan email kerja.</p>
              </div>

              <div className="mb-7 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button type="button" onClick={() => setRole("staff")} className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${role === "staff" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
                  Staff
                </button>
                <button type="button" onClick={() => setRole("admin")} className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${role === "admin" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
                  Admin / HR
                </button>
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="mockup-access-code">Kode akses</Label>
                  <div className="relative">
                    <Fingerprint className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input id="mockup-access-code" value={accessCode} onChange={(event) => setAccessCode(event.target.value)} placeholder={role === "staff" ? "Contoh: STF-001" : "Contoh: ADM-001"} className="h-12 border-slate-200 bg-white pl-10 focus-visible:ring-amber-500" />
                  </div>
                </div>
                <Button type="button" onClick={() => setShowDemoHint(true)} className="h-12 w-full bg-[#17233d] text-white hover:bg-[#223252]">
                  <LogIn className="mr-2 h-4 w-4" />
                  Masuk sebagai {role === "staff" ? "Staff" : "Admin"}
                  <ArrowRight className="ml-auto h-4 w-4" />
                </Button>
                <Button type="button" variant="outline" className="h-12 w-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={() => setShowDemoHint(true)}>
                  Lanjutkan dengan email kerja
                </Button>
              </div>

              {showDemoHint && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm leading-6 text-slate-600">
                  <div className="flex items-start gap-3">
                    <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
                    <p>
                      Ini adalah mockup. Untuk melihat tampilan portal, gunakan tombol di bagian atas atau <button type="button" className="font-semibold text-amber-800 underline underline-offset-2" onClick={() => setLocation("/mockup/staff")}>buka Portal Staff</button>.
                      {accessCode ? ` Kode “${accessCode}” sudah tertangkap sebagai contoh input.` : ""}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-5 text-xs text-slate-500">
                <span>Butuh bantuan akses?</span>
                <button type="button" onClick={() => setShowDemoHint(true)} className="font-medium text-amber-700 hover:text-amber-800">Hubungi Admin</button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "Hadir") return <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50">{status}</Badge>;
  return <Badge className="border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50">{status}</Badge>;
}

function StaffPortalDashboard() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("Ringkasan");
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveSubmitted, setLeaveSubmitted] = useState(false);

  const navItems = [
    { label: "Ringkasan", icon: Home },
    { label: "Absensi Saya", icon: Clock3 },
    { label: "Pengajuan Cuti", icon: FileText },
    { label: "Riwayat", icon: History },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f8f4eb] text-slate-900">
      <SacredGeometryBackground />
      <PreviewRibbon active="portal" />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1440px] pt-10">
        <aside className={`fixed inset-y-10 left-0 z-40 w-72 border-r border-amber-100 bg-[#fffdf8]/95 px-5 py-6 shadow-xl backdrop-blur-md transition-transform lg:sticky lg:top-10 lg:flex lg:h-[calc(100vh-2.5rem)] lg:translate-x-0 lg:flex-col lg:shadow-none ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="mb-10 flex items-center gap-3 px-3">
            <SacredMark compact />
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-amber-700">Precision Portal</p>
              <p className="font-semibold text-slate-900">Sistem Absensi</p>
            </div>
          </div>
          <div className="mb-7 rounded-2xl bg-[#17233d] p-4 text-white">
            <div className="flex items-center gap-3">
              <Avatar className="h-11 w-11 border border-amber-200/70 bg-amber-100">
                <AvatarFallback className="bg-amber-100 text-sm font-semibold text-[#17233d]">AR</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">Alya Rahmawati</p>
                <p className="truncate text-xs text-slate-300">Marketing Executive</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-300">
              <span>Employee ID</span>
              <span className="font-medium text-amber-200">STF-001</span>
            </div>
          </div>
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Menu Saya</p>
          <nav className="space-y-1">
            {navItems.map(({ label, icon: Icon }) => (
              <button key={label} type="button" onClick={() => setActiveNav(label)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${activeNav === label ? "bg-amber-50 font-semibold text-amber-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>
                <Icon className={`h-4 w-4 ${activeNav === label ? "text-amber-700" : "text-slate-400"}`} />
                {label}
                {label === "Pengajuan Cuti" && <span className="ml-auto rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white">1</span>}
              </button>
            ))}
          </nav>
          <div className="mt-auto rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800"><ShieldCheck className="h-4 w-4 text-amber-700" />Data personal terlindungi</div>
            <p className="text-xs leading-5 text-slate-500">Anda hanya dapat melihat data absensi milik akun ini.</p>
          </div>
          <Link href="/mockup/login">
            <button type="button" className="mt-5 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"><LogOut className="h-4 w-4" />Keluar dari portal</button>
          </Link>
        </aside>
        {mobileMenuOpen && <button type="button" aria-label="Tutup menu" onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 z-30 bg-slate-900/20 lg:hidden" />}

        <main className="min-w-0 flex-1 px-4 pb-10 sm:px-8 lg:px-10">
          <header className="flex items-center justify-between border-b border-amber-100/80 py-5 lg:py-7">
            <div className="flex items-center gap-3">
              <Button type="button" variant="outline" size="icon" onClick={() => setMobileMenuOpen(true)} className="border-amber-200 bg-white/70 lg:hidden"><Menu className="h-4 w-4" /></Button>
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-amber-700">Jumat, 15 Agustus 2026</p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Selamat pagi, Alya</h1>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" className="hidden rounded-xl p-2 text-slate-400 hover:bg-white hover:text-slate-700 sm:block"><MoreHorizontal className="h-5 w-5" /></button>
              <Avatar className="h-10 w-10 border border-amber-200 bg-amber-50"><AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">AR</AvatarFallback></Avatar>
            </div>
          </header>

          <div className="py-7">
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-2 text-sm font-medium text-amber-700">Ringkasan aktivitas</p>
                <h2 className="text-xl font-semibold text-slate-950">Status Anda hari ini</h2>
              </div>
              <Button type="button" className="bg-[#17233d] text-white hover:bg-[#223252]" onClick={() => setShowLeaveForm(true)}><FileText className="mr-2 h-4 w-4" />Ajukan cuti</Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-slate-500">Check-in hari ini</span><span className="rounded-xl bg-emerald-50 p-2 text-emerald-600"><LogIn className="h-4 w-4" /></span></div><p className="text-2xl font-semibold text-slate-950">08:01</p><p className="mt-1 text-xs text-emerald-600">Tepat waktu</p></CardContent></Card>
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-slate-500">Check-out terakhir</span><span className="rounded-xl bg-blue-50 p-2 text-blue-600"><LogOut className="h-4 w-4" /></span></div><p className="text-2xl font-semibold text-slate-950">17:06</p><p className="mt-1 text-xs text-slate-500">Kemarin, 14 Agustus</p></CardContent></Card>
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-slate-500">Sisa cuti tahunan</span><span className="rounded-xl bg-amber-50 p-2 text-amber-700"><WalletCards className="h-4 w-4" /></span></div><p className="text-2xl font-semibold text-slate-950">8 <span className="text-sm font-normal text-slate-500">hari</span></p><p className="mt-1 text-xs text-slate-500">Dari total 12 hari</p></CardContent></Card>
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-slate-500">Pengajuan aktif</span><span className="rounded-xl bg-violet-50 p-2 text-violet-600"><FileText className="h-4 w-4" /></span></div><p className="text-2xl font-semibold text-slate-950">1</p><p className="mt-1 text-xs text-violet-600">Menunggu persetujuan</p></CardContent></Card>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
                  <div><CardTitle className="text-base text-slate-900">Aktivitas minggu ini</CardTitle><p className="mt-1 text-xs text-slate-500">Durasi kerja efektif per hari</p></div>
                  <Button type="button" variant="outline" className="border-slate-200 text-xs text-slate-600">11 – 15 Agu <ChevronDown className="ml-2 h-3.5 w-3.5" /></Button>
                </CardHeader>
                <CardContent className="p-5">
                  <div className="flex h-48 items-end gap-3 border-b border-l border-slate-200 px-3 pb-0 pt-5 sm:gap-6">
                    {weeklyBars.map((bar) => (
                      <div key={bar.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                        <span className="hidden text-[10px] text-slate-400 sm:block">{bar.label}</span>
                        <div className="group relative flex w-full max-w-12 items-end justify-center" style={{ height: "100%" }}>
                          <div className="w-full rounded-t-lg bg-gradient-to-t from-amber-600 to-amber-300 transition group-hover:from-amber-700 group-hover:to-amber-400" style={{ height: bar.height }} />
                        </div>
                        <span className="text-[11px] font-medium text-slate-500">{bar.day}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs text-slate-500"><span>Rata-rata 7j 58m per hari</span><span className="font-medium text-emerald-600">+4,2% dari minggu lalu</span></div>
                </CardContent>
              </Card>

              <Card className="border-amber-100 bg-[#17233d] text-white shadow-sm">
                <CardHeader><CardTitle className="flex items-center gap-2 text-base text-white"><CalendarDays className="h-4 w-4 text-amber-200" />Pengajuan cuti terakhir</CardTitle></CardHeader>
                <CardContent>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold">Cuti keluarga</p><p className="mt-1 text-xs text-slate-300">18 – 19 Agustus 2026</p></div><Badge className="border-amber-200/30 bg-amber-200/10 text-amber-100 hover:bg-amber-200/10">Menunggu</Badge></div>
                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-300"><Clock3 className="h-3.5 w-3.5" />Dikirim 12 Agustus 2026</div>
                  </div>
                  <button type="button" onClick={() => { setActiveNav("Pengajuan Cuti"); setShowLeaveForm(true); }} className="mt-4 flex items-center text-xs font-medium text-amber-200 hover:text-white">Lihat semua pengajuan <ArrowRight className="ml-2 h-3.5 w-3.5" /></button>
                </CardContent>
              </Card>
            </div>

            <Card className="mt-6 border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
              <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="text-base text-slate-900">Riwayat absensi</CardTitle><p className="mt-1 text-xs text-slate-500">Catatan dari CSV terakhir yang diunggah Admin</p></div><Button type="button" variant="outline" className="w-full border-slate-200 text-slate-600 sm:w-auto"><CalendarDays className="mr-2 h-3.5 w-3.5" />1 – 15 Agustus 2026</Button></CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-400"><tr><th className="px-5 py-3 font-medium">Tanggal</th><th className="px-5 py-3 font-medium">Check-in</th><th className="px-5 py-3 font-medium">Check-out</th><th className="px-5 py-3 font-medium">Durasi</th><th className="px-5 py-3 font-medium">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{attendanceRows.map((row) => <tr key={row.date} className="hover:bg-amber-50/30"><td className="px-5 py-4 font-medium text-slate-800">{row.date}</td><td className="px-5 py-4 text-slate-600">{row.in}</td><td className="px-5 py-4 text-slate-600">{row.out}</td><td className="px-5 py-4 text-slate-500">{row.total}</td><td className="px-5 py-4"><StatusBadge status={row.status} /></td></tr>)}</tbody></table>
                </div>
              </CardContent>
            </Card>
          </div>
          <footer className="border-t border-amber-100 py-5 text-xs text-slate-400">Data terakhir diperbarui oleh Admin pada 15 Agustus 2026, 08:20 WIB.</footer>
        </main>
      </div>

      {showLeaveForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl border border-amber-200 bg-[#fffdf8] p-6 shadow-2xl sm:rounded-3xl sm:p-8">
            <div className="flex items-start justify-between gap-4"><div><p className="text-sm font-medium text-amber-700">Pengajuan baru</p><h2 className="mt-1 text-2xl font-semibold text-slate-950">Ajukan cuti</h2></div><button type="button" onClick={() => setShowLeaveForm(false)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button></div>
            {leaveSubmitted ? (
              <div className="py-10 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" /><h3 className="mt-4 text-lg font-semibold text-slate-900">Pengajuan tersimpan di mockup</h3><p className="mt-2 text-sm text-slate-500">Pada sistem produksi, pengajuan ini akan masuk ke antrean persetujuan Admin.</p><Button type="button" onClick={() => { setLeaveSubmitted(false); setShowLeaveForm(false); }} className="mt-6 bg-[#17233d] text-white hover:bg-[#223252]">Kembali ke portal</Button></div>
            ) : (
              <div className="mt-7 space-y-5"><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="leave-start">Mulai</Label><div className="relative"><CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input id="leave-start" type="date" defaultValue="2026-08-18" className="h-11 border-slate-200 pl-10" /></div></div><div className="space-y-2"><Label htmlFor="leave-end">Selesai</Label><div className="relative"><CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input id="leave-end" type="date" defaultValue="2026-08-19" className="h-11 border-slate-200 pl-10" /></div></div></div><div className="space-y-2"><Label htmlFor="leave-reason">Keperluan</Label><textarea id="leave-reason" defaultValue="Keperluan keluarga" className="min-h-28 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100" /></div><div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3 text-xs leading-5 text-slate-600"><span className="font-semibold text-slate-800">Ringkasan:</span> 2 hari cuti akan diajukan. Saldo setelah disetujui menjadi 6 hari.</div><Button type="button" onClick={() => setLeaveSubmitted(true)} className="h-11 w-full bg-[#17233d] text-white hover:bg-[#223252]">Kirim pengajuan <ArrowRight className="ml-2 h-4 w-4" /></Button></div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function StaffPortalMockup() {
  const [location] = useLocation();
  return location.endsWith("/staff") ? <StaffPortalDashboard /> : <LoginMockup />;
}
