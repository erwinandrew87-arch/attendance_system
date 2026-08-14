import { useMemo, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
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
  FileCheck2,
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

const picLogoSrc = "/manus-storage/pic-white_b70fd3db.png";

function PicLogo({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  return <img src={picLogoSrc} alt="PIC Puri Intergen Church" className={`${dark ? "brightness-0 opacity-80" : ""} object-contain ${className}`} />;
}

function PreviewRibbon({ active, live = false }: { active: "login" | "portal"; live?: boolean }) {
  return (
    <div className="fixed inset-x-0 top-0 z-50 border-b border-amber-200/80 bg-[#fff9ed]/95 px-4 py-2 text-xs text-slate-600 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-amber-600" />
          <span className="font-medium text-slate-700">{live ? "Portal Produksi" : "UI Mockup Preview"}</span>
          <span className="hidden text-slate-400 sm:inline">{live ? "Data akun dan absensi dari backend" : "Data contoh — belum terhubung ke autentikasi produksi"}</span>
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
  const [loginError, setLoginError] = useState("");
  const staffLoginMutation = trpc.attendance.staffLogin.useMutation();

  const submitLogin = async () => {
    setLoginError("");
    if (role === "admin") {
      startLogin();
      return;
    }
    if (!accessCode.trim()) {
      setLoginError("Masukkan kode akses yang diberikan Admin.");
      return;
    }
    try {
      const res = await staffLoginMutation.mutateAsync({ accessCode: accessCode.trim() });
      if (res && res.sessionToken) {
        try {
          sessionStorage.setItem("manus-cookie", `manus-session=${res.sessionToken};`);
        } catch (e) {}
      }
      setLocation("/mockup/staff");
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Login gagal. Periksa kode akses Anda.");
    }
  };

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
            <div className="relative z-10 flex items-center gap-4">
              <PicLogo className="h-16 w-40" />
              <div className="border-l border-amber-200/30 pl-4">
                <p className="text-xs uppercase tracking-[0.24em] text-amber-200">PORTAL KARYAWAN</p>
                <p className="mt-1 text-sm font-semibold tracking-wide text-white">Puri Intergen Church</p>
                <p className="mt-1 text-xs text-slate-300">Fulltimer Attendance System</p>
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
              <div className="mb-5 flex flex-col items-start gap-3">
                <PicLogo dark className="h-12 w-48" />
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-amber-700">PORTAL KARYAWAN</p>
                  <p className="mt-1 font-semibold text-slate-900">Puri Intergen Church</p>
                  <p className="mt-1 text-xs text-slate-500">Fulltimer Attendance System</p>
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
                <Button type="button" onClick={submitLogin} disabled={staffLoginMutation.isPending} className="h-12 w-full bg-[#17233d] text-white hover:bg-[#223252]">
                  <LogIn className="mr-2 h-4 w-4" />
                  {staffLoginMutation.isPending ? "Memeriksa akses..." : `Masuk sebagai ${role === "staff" ? "Staff" : "Admin"}`}
                  <ArrowRight className="ml-auto h-4 w-4" />
                </Button>
                <Button type="button" variant="outline" className="h-12 w-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={() => startLogin()}>
                  Lanjutkan dengan email kerja
                </Button>
              </div>

              {loginError && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700" role="alert">{loginError}</div>}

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

function formatDuration(start: string, end: string) {
  if (start === "-" || end === "-") return "Belum lengkap";
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);
  const minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute);
  if (!Number.isFinite(minutes) || minutes <= 0) return "-";
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}j ${String(minutes % 60).padStart(2, "0")}m`;
}

function formatAttendanceDate(date: string) {
  const [day, month, year] = date.split("/");
  if (!day || !month || !year) return date;
  const parsed = new Date(Number(year), Number(month) - 1, Number(day));
  return parsed.toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "short" });
}

function StatusBadge({ status }: { status: string }) {
  if (status === "Hadir") return <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50">{status}</Badge>;
  return <Badge className="border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50">{status}</Badge>;
}

function StaffPortalDashboard() {
  const { user, loading: authLoading } = useAuth();
  const isLive = Boolean(user) && !authLoading;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("Ringkasan");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveSubmitted, setLeaveSubmitted] = useState(false);
  const [leaveStart, setLeaveStart] = useState("2026-08-18");
  const [leaveEnd, setLeaveEnd] = useState("2026-08-19");
  const [leaveReason, setLeaveReason] = useState("Keperluan keluarga");
  const [leaveError, setLeaveError] = useState("");
  const [periodStart, setPeriodStart] = useState("2026-08-01");
  const [periodEnd, setPeriodEnd] = useState("2026-08-31");
  const utils = trpc.useUtils();
  const attendanceQuery = trpc.attendance.getMyAttendance.useQuery(
    { startDate: periodStart, endDate: periodEnd },
    { enabled: isLive, retry: false },
  );
  const leaveQuery = trpc.attendance.getLeaveRequests.useQuery(undefined, { enabled: isLive, retry: false });
  const itemRequestsQuery = trpc.attendance.getItemRequests.useQuery(undefined, { enabled: isLive, retry: false });

  const [itemName, setItemName] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [branch, setBranch] = useState<"Puri" | "HOB" | "LOT">("Puri");
  const [room, setRoom] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState("");
  const [itemError, setItemError] = useState("");
  const [itemSubmitted, setItemSubmitted] = useState(false);

  const requestLeaveMutation = trpc.attendance.requestLeave.useMutation({
    onSuccess: async () => {
      setLeaveSubmitted(true);
      await utils.attendance.getLeaveRequests.invalidate();
    },
    onError: (error) => setLeaveError(error.message),
  });

  const requestItemMutation = trpc.attendance.requestItem.useMutation({
    onSuccess: async () => {
      setItemSubmitted(true);
      await utils.attendance.getItemRequests.invalidate();
    },
    onError: (error) => setItemError(error.message),
  });
  const liveRows = useMemo(() => (attendanceQuery.data?.attendance ?? []).map((row) => ({
    date: formatAttendanceDate(row.date),
    in: row.check_in,
    out: row.check_out,
    total: formatDuration(row.check_in, row.check_out),
    status: row.check_in === "-" ? "Tidak hadir" : row.check_out === "-" ? "Perlu perhatian" : "Hadir",
  })), [attendanceQuery.data?.attendance]);
  const currentAttendance = attendanceQuery.data?.attendance?.[0];
  const currentCheckIn = isLive ? currentAttendance?.check_in || "-" : "08:01";
  const latestCheckOut = isLive
    ? currentAttendance?.check_out && currentAttendance.check_out !== "-"
      ? currentAttendance.check_out
      : attendanceQuery.data?.attendance?.find((row) => row.check_out && row.check_out !== "-")?.check_out || "-"
    : "17:06";
  const latestCheckOutLabel = isLive ? (latestCheckOut === "-" ? "Belum tercatat" : "Terakhir tercatat") : "Kemarin, 14 Agustus";
  const rows = isLive ? liveRows : attendanceRows;
  const displayName = isLive ? attendanceQuery.data?.personName || user?.name || "Staff" : "Alya Rahmawati";
  const leaveBalance = isLive ? attendanceQuery.data?.leaveBalance ?? 0 : 8;
  const liveRequests = isLive ? (leaveQuery.data ?? []) : [];
  const pendingCount = isLive ? liveRequests.filter((request) => request.status === "pending").length : 1;
  const latestRequest = liveRequests[0];
  const requestStatusLabel = latestRequest?.status === "approved" ? "Disetujui" : latestRequest?.status === "rejected" ? "Ditolak" : "Menunggu";
  const requestPeriod = latestRequest ? `${latestRequest.startDate} – ${latestRequest.endDate}` : "Belum ada pengajuan";
  const requestReason = latestRequest?.reason || "Ajukan cuti melalui formulir di portal.";
  const leaveDayCount = Math.max(1, Math.floor((Date.parse(leaveEnd) - Date.parse(leaveStart)) / 86400000) + 1);
  const liveProfileMapped = attendanceQuery.data?.profileMapped === true;
  const liveDatasetAvailable = attendanceQuery.data?.datasetAvailable === true;

  const submitLeave = () => {
    setLeaveError("");
    if (!leaveStart || !leaveEnd || leaveStart > leaveEnd) {
      setLeaveError("Tanggal mulai harus lebih awal atau sama dengan tanggal selesai.");
      return;
    }
    if (!leaveReason.trim()) {
      setLeaveError("Keperluan cuti wajib diisi.");
      return;
    }
    if (isLive) {
      requestLeaveMutation.mutate({ startDate: leaveStart, endDate: leaveEnd, reason: leaveReason.trim() });
    } else {
      setLeaveSubmitted(true);
    }
  };

  const navItems = [
    { label: "Ringkasan", icon: Home },
    { label: "Tugas", icon: FileText, children: ["Tambah Tugas", "Daftar Tugas", "Chat"] },
    { label: "Absensi", icon: Clock3, children: ["Kehadiran", "Pengajuan Cuti"] },
    { label: "Operasional", icon: FileCheck2, children: ["Inventaris", "Pengajuan Barang"] },
    { label: "Riwayat", icon: History },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f8f4eb] text-slate-900">
      <SacredGeometryBackground />
      <PreviewRibbon active="portal" live={isLive} />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1440px] pt-10">
        <aside className={`fixed inset-y-10 left-0 z-40 w-72 border-r border-amber-100 bg-[#fffdf8]/95 px-5 py-6 shadow-xl backdrop-blur-md transition-transform lg:sticky lg:top-10 lg:flex lg:h-[calc(100vh-2.5rem)] lg:translate-x-0 lg:flex-col lg:shadow-none ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="mb-10 flex flex-col items-start gap-3 px-3">
            <PicLogo dark className="h-10 w-44" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-amber-700">PORTAL KARYAWAN</p>
              <p className="font-semibold text-slate-900">Puri Intergen Church</p>
              <p className="text-xs text-slate-500">Fulltimer Attendance System</p>
            </div>
          </div>
          <div className="mb-7 rounded-2xl bg-[#17233d] p-4 text-white">
            <div className="flex items-center gap-3">
              <Avatar className="h-11 w-11 border border-amber-200/70 bg-amber-100">
                <AvatarFallback className="bg-amber-100 text-sm font-semibold text-[#17233d]">AR</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-sm font-semibold">{displayName}</p>
                <p className="truncate text-xs text-slate-300">Marketing Executive</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-300">
              <span>Employee ID</span>
              <span className="font-medium text-amber-200">STF-001</span>
            </div>
          </div>
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Menu Saya</p>
          <nav className="space-y-2">
            {navItems.map(({ label, icon: Icon, children }) => {
              const isGroup = Boolean(children);
              const isOpen = Boolean(openGroups[label]);
              const isActive = activeNav === label || Boolean(children?.includes(activeNav));
              return (
                <div key={label} className="space-y-1">
                  <button
                    type="button"
                    aria-expanded={isGroup ? isOpen : undefined}
                    aria-controls={isGroup ? `staff-nav-${label.toLowerCase()}` : undefined}
                    onClick={() => {
                      if (children) {
                        setOpenGroups((current) => ({ ...current, [label]: !current[label] }));
                      } else {
                        setActiveNav(label);
                      }
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${isActive ? "bg-amber-50 font-semibold text-amber-900" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? "text-amber-700" : "text-slate-400"}`} />
                    <span>{label}</span>
                    {label === "Absensi" && <span className="ml-auto rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white">1</span>}
                    {children && <ChevronDown className={`ml-auto h-4 w-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />}
                  </button>
                  {children && isOpen && (
                    <div id={`staff-nav-${label.toLowerCase()}`} className="ml-7 space-y-1 border-l-2 border-amber-200/60 pl-3">
                      {children.map((child) => (
                        <button key={child} type="button" onClick={() => setActiveNav(child)} className={`flex w-full items-center rounded-lg px-2.5 py-2 text-left text-xs transition ${activeNav === child ? "bg-amber-100/50 font-bold text-amber-900" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}>
                          {child}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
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
            {isLive && attendanceQuery.isLoading && <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-800">Memuat absensi dan profil Anda...</div>}
            {isLive && attendanceQuery.error && <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">Data absensi belum dapat dimuat: {attendanceQuery.error.message}</div>}
            {isLive && !attendanceQuery.isLoading && !attendanceQuery.error && !liveProfileMapped && <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm leading-6 text-amber-900">Akun Anda sudah masuk, tetapi belum dipetakan Admin ke <strong>Person ID</strong> pada CSV. Data contoh tidak ditampilkan sebagai data produksi.</div>}
            {isLive && !attendanceQuery.isLoading && !attendanceQuery.error && liveProfileMapped && !liveDatasetAvailable && <div className="mb-6 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm leading-6 text-slate-600">Profil Anda sudah terhubung, tetapi belum ada dataset CSV admin yang tersedia.</div>}
            
            {activeNav === "Tambah Tugas" && (
              <div className="space-y-6">
                <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                  <CardHeader><CardTitle className="text-base text-slate-900">Tambah Tugas Baru</CardTitle><p className="mt-1 text-xs text-slate-500">Isi detail pekerjaan, kategori, estimasi tanggal selesai, dan tingkat prioritas.</p></CardHeader>
                  <CardContent className="space-y-4 p-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2"><Label>Nama Tugas</Label><Input placeholder="Contoh: Penyusunan Laporan Bulanan PIC" className="h-11 border-slate-200" /></div>
                      <div className="space-y-2">
                        <Label>Kategori & Sub Kategori</Label>
                        <select className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none">
                          <option>Administrasi - Keuangan</option>
                          <option>Operasional - Ibadah Minggu</option>
                          <option>Media & Kreatif - Desain Banner</option>
                        </select>
                      </div>
                      <div className="space-y-2"><Label>Estimasi Tanggal Selesai</Label><Input type="date" defaultValue="2026-08-25" className="h-11 border-slate-200" /></div>
                      <div className="space-y-2">
                        <Label>Tingkat Prioritas</Label>
                        <select defaultValue="normal" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none">
                          <option value="high">Tinggi (High)</option>
                          <option value="normal">Normal</option>
                          <option value="low">Rendah (Low)</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2 space-y-2"><Label>Deskripsi Pekerjaan</Label><textarea placeholder="Tuliskan rincian tugas secara lengkap..." className="min-h-28 w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none" /></div>
                    </div>
                    <Button type="button" onClick={() => alert("Selamat, tugas Anda telah berhasil dikirim.")} className="mt-2 bg-[#17233d] text-white hover:bg-[#223252]">Kirim Tugas</Button>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeNav === "Daftar Tugas" && (
              <div className="space-y-6">
                <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                  <CardHeader className="flex flex-row items-center justify-between"><CardTitle className="text-base text-slate-900">Daftar Tugas Saya</CardTitle><Button type="button" onClick={() => setActiveNav("Tambah Tugas")} className="bg-[#17233d] text-white">Tambah Tugas</Button></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
                      <div className="flex items-start justify-between">
                        <div><div className="flex items-center gap-2"><h3 className="font-semibold text-slate-900">Penyusunan Laporan Bulanan PIC</h3><Badge className="border-amber-200 bg-amber-50 text-amber-800">Normal</Badge></div><p className="mt-1 text-xs text-slate-500">Kategori: Administrasi · Deadline: 25 Agu 2026</p></div>
                        <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">Dalam Proses</Badge>
                      </div>
                      <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-3">
                        <Button type="button" variant="outline" size="sm" onClick={() => alert("Modal tambah aktivitas dibuka.")}>+ Tambah Aktivitas</Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => alert("Submit Done dikirim ke Atasan untuk review.")}>Submit Done</Button>
                        <Button type="button" variant="ghost" size="sm" className="text-rose-600 hover:bg-rose-50" onClick={() => alert("Permintaan hapus dikirim ke Admin.")}>Request Hapus</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeNav === "Chat" && (() => {
              const [chatTab, setChatTab] = useState<"general" | "private">("general");
              const [chatInput, setChatInput] = useState("");
              const chatQuery = trpc.tasks.listChatMessages.useQuery(
                { isGeneral: chatTab === "general" ? 1 : 0 },
                { enabled: isLive, refetchInterval: 3000 }
              );
              const sendChatMutation = trpc.tasks.sendChatMessage.useMutation({
                onSuccess: async () => {
                  setChatInput("");
                  await utils.tasks.listChatMessages.invalidate();
                },
              });
              const messages = isLive ? (chatQuery.data ?? []) : [
                { id: 1, senderName: "Admin PIC", message: "Selamat pagi rekan-rekan, mohon update laporan mingguan sebelum hari Jumat ya.", createdAt: Date.now() - 3600000, isGeneral: 1 },
                { id: 2, senderName: "Alya Rahmawati", message: "Baik, laporan sedang diproses.", createdAt: Date.now() - 1800000, isGeneral: 1 }
              ];
              const handleSend = () => {
                if (!chatInput.trim()) return;
                if (isLive) {
                  sendChatMutation.mutate({ message: chatInput.trim(), isGeneral: chatTab === "general" ? 1 : 0 });
                }
              };
              return (
                <div className="space-y-6">
                  <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                    <CardHeader><CardTitle className="text-base text-slate-900">Pusat Pesan & Forum Umum</CardTitle><p className="mt-1 text-xs text-slate-500">Chat pribadi antarstaff atau diskusi di forum umum gereja.</p></CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex gap-2 border-b border-slate-100 pb-3">
                        <Button type="button" variant={chatTab === "general" ? "default" : "outline"} size="sm" onClick={() => setChatTab("general")} className={chatTab === "general" ? "bg-amber-900 text-white" : "bg-amber-50 text-amber-900"}>Forum Umum PIC</Button>
                        <Button type="button" variant={chatTab === "private" ? "default" : "outline"} size="sm" onClick={() => setChatTab("private")} className={chatTab === "private" ? "bg-amber-900 text-white" : "text-slate-700"}>Chat Pribadi</Button>
                      </div>
                      <div className="h-72 rounded-xl border border-slate-200 bg-slate-50 p-4 overflow-y-auto space-y-3">
                        {messages.length === 0 ? (
                          <div className="py-12 text-center text-xs text-slate-400">Belum ada pesan dalam percakapan ini. Mulai percakapan sekarang!</div>
                        ) : (
                          messages.map((m: any) => (
                            <div key={m.id} className={`rounded-xl p-3 shadow-sm max-w-md ${m.senderName === displayName || m.senderName?.includes("Staff") ? "bg-amber-100/70 ml-auto" : "bg-white"}`}>
                              <p className="text-xs font-semibold text-amber-900">{m.senderName || "Rekan Kerja"}</p>
                              <p className="mt-1 text-sm text-slate-800">{m.message}</p>
                              <span className="mt-1 block text-[10px] text-slate-400">{new Date(m.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Input value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") handleSend(); }} placeholder={chatTab === "general" ? "Kirim pesan ke forum umum..." : "Kirim pesan pribadi..."} className="h-11 border-slate-200 bg-white" />
                        <Button type="button" onClick={handleSend} disabled={sendChatMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">Kirim</Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })()}

            {activeNav === "Kehadiran" && (
              <div className="space-y-6">
                <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-base text-slate-900">Kehadiran</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Ringkasan check-in hari ini dan check-out terakhir yang tercatat.</p>
                  </CardHeader>
                  <CardContent className="grid gap-4 p-6 sm:grid-cols-2">
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-600">Check-in hari ini</p>
                        <LogIn className="h-5 w-5 text-emerald-600" />
                      </div>
                      <p className="mt-4 text-3xl font-semibold text-emerald-700">{currentCheckIn}</p>
                      <p className="mt-1 text-xs text-slate-500">{currentCheckIn === "-" ? "Belum ada data check-in" : "Tercatat tepat waktu"}</p>
                    </div>
                    <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-600">Check-out terakhir</p>
                        <LogOut className="h-5 w-5 text-blue-600" />
                      </div>
                      <p className="mt-4 text-3xl font-semibold text-blue-700">{latestCheckOut}</p>
                      <p className="mt-1 text-xs text-slate-500">{latestCheckOutLabel}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeNav === "Inventaris" && (
              <div className="space-y-6">
                <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                  <CardHeader className="flex flex-row items-center justify-between"><CardTitle className="text-base text-slate-900">Opname & Tambah Inventaris Cabang</CardTitle><Button onClick={() => alert("Form tambah barang inventaris")} className="bg-[#17233d] text-white">Tambah Barang</Button></CardHeader>
                  <CardContent className="p-5">
                    <p className="text-xs text-slate-500 mb-4">Fitur ini aktif sesuai izin hak akses Admin. Anda dapat menambah atau melakukan opname barang tanpa hak akses hapus.</p>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">Belum ada data opname inventaris baru. Klik Tambah Barang untuk memulai opname.</div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeNav === "Pengajuan Cuti" && (
              <div className="space-y-6">
                <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                  <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <CardTitle className="text-base text-slate-900">Status & Riwayat Pengajuan Cuti</CardTitle>
                      <p className="mt-1 text-xs text-slate-500">Pantau status persetujuan cuti Anda atau ajukan cuti baru.</p>
                    </div>
                    <Button type="button" onClick={() => setShowLeaveForm(true)} className="bg-[#17233d] text-white hover:bg-[#223252]">
                      <FileText className="mr-2 h-4 w-4" /> Ajukan Cuti Baru
                    </Button>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[680px] text-left text-sm">
                        <thead className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                          <tr>
                            <th className="px-5 py-3 font-semibold">Periode</th>
                            <th className="px-5 py-3 font-semibold">Keperluan</th>
                            <th className="px-5 py-3 font-semibold">Jenis</th>
                            <th className="px-5 py-3 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          <tr>
                            <td className="px-5 py-4 text-slate-700">{requestPeriod}</td>
                            <td className="px-5 py-4 font-medium text-slate-800">{requestReason}</td>
                            <td className="px-5 py-4 text-slate-600">Cuti Tahunan</td>
                            <td className="px-5 py-4"><Badge className="border-amber-200 bg-amber-50 text-amber-700">{requestStatusLabel}</Badge></td>
                          </tr>
                          <tr>
                            <td className="px-5 py-4 text-slate-700">10–11 Juli 2026</td>
                            <td className="px-5 py-4 font-medium text-slate-800">Keperluan Keluarga</td>
                            <td className="px-5 py-4 text-slate-600">Cuti Tahunan</td>
                            <td className="px-5 py-4"><Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">Disetujui Admin</Badge></td>
                          </tr>
                          {isLive && liveRequests.length === 0 && (
                            <tr><td colSpan={4} className="px-5 py-8 text-center text-sm text-slate-500">Belum ada pengajuan cuti lain.</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeNav === "Ringkasan" && (
              <>
                <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="mb-2 text-sm font-medium text-amber-700">Ringkasan aktivitas</p>
                    <h2 className="text-xl font-semibold text-slate-950">Status Anda hari ini</h2>
                  </div>
                  <Button type="button" className="bg-[#17233d] text-white hover:bg-[#223252]" onClick={() => setShowLeaveForm(true)}><FileText className="mr-2 h-4 w-4" />Ajukan cuti</Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-slate-500">Check-in hari ini</span><span className="rounded-xl bg-emerald-50 p-2 text-emerald-600"><LogIn className="h-4 w-4" /></span></div><p className="text-2xl font-semibold text-slate-950">{currentCheckIn}</p><p className="mt-1 text-xs text-emerald-600">Tepat waktu</p></CardContent></Card>
                  <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-slate-500">Check-out terakhir</span><span className="rounded-xl bg-blue-50 p-2 text-blue-600"><LogOut className="h-4 w-4" /></span></div><p className="text-2xl font-semibold text-slate-950">{latestCheckOut}</p><p className="mt-1 text-xs text-slate-500">{latestCheckOutLabel}</p></CardContent></Card>
                  <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-slate-500">Sisa cuti tahunan</span><span className="rounded-xl bg-amber-50 p-2 text-amber-700"><WalletCards className="h-4 w-4" /></span></div><p className="text-2xl font-semibold text-slate-950">{leaveBalance} <span className="text-sm font-normal text-slate-500">hari</span></p><p className="mt-1 text-xs text-slate-500">Dari total 12 hari</p></CardContent></Card>
                  <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-slate-500">Pengajuan aktif</span><span className="rounded-xl bg-violet-50 p-2 text-violet-600"><FileText className="h-4 w-4" /></span></div><p className="text-2xl font-semibold text-slate-950">{pendingCount}</p><p className="mt-1 text-xs text-violet-600">{isLive ? "Dari akun Anda" : "Menunggu persetujuan"}</p></CardContent></Card>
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
                        <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold">{requestReason}</p><p className="mt-1 text-xs text-slate-300">{requestPeriod}</p></div><Badge className="border-amber-200/30 bg-amber-200/10 text-amber-100 hover:bg-amber-200/10">{requestStatusLabel}</Badge></div>
                        <div className="mt-4 flex items-center gap-2 text-xs text-slate-300"><Clock3 className="h-3.5 w-3.5" />{isLive ? "Tersimpan di sistem" : "Dikirim 12 Agustus 2026"}</div>
                      </div>
                      <button type="button" onClick={() => { setActiveNav("Pengajuan Cuti"); setShowLeaveForm(true); }} className="mt-4 flex items-center text-xs font-medium text-amber-200 hover:text-white">Lihat semua pengajuan <ArrowRight className="ml-2 h-3.5 w-3.5" /></button>
                    </CardContent>
                  </Card>
                </div>
              </>
            )}

            {(activeNav === "Ringkasan" || activeNav === "Riwayat") && (
              <Card className="mt-6 border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="text-base text-slate-900">Riwayat absensi</CardTitle><p className="mt-1 text-xs text-slate-500">{isLive ? "Rentang data dari backend akun Anda" : "Catatan dari CSV terakhir yang diunggah Admin"}</p></div><div className="flex w-full flex-wrap items-center gap-2 sm:w-auto"><Input aria-label="Tanggal mulai absensi" type="date" value={periodStart} onChange={(event) => setPeriodStart(event.target.value)} className="h-9 w-[135px] border-slate-200 text-xs" /><span className="text-xs text-slate-400">s/d</span><Input aria-label="Tanggal akhir absensi" type="date" value={periodEnd} onChange={(event) => setPeriodEnd(event.target.value)} className="h-9 w-[135px] border-slate-200 text-xs" /></div></CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-400"><tr><th className="px-5 py-3 font-medium">Tanggal</th><th className="px-5 py-3 font-medium">Check-in</th><th className="px-5 py-3 font-medium">Check-out</th><th className="px-5 py-3 font-medium">Durasi</th><th className="px-5 py-3 font-medium">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row) => <tr key={row.date} className="hover:bg-amber-50/30"><td className="px-5 py-4 font-medium text-slate-800">{row.date}</td><td className="px-5 py-4 text-slate-600">{row.in}</td><td className="px-5 py-4 text-slate-600">{row.out}</td><td className="px-5 py-4 text-slate-500">{row.total}</td><td className="px-5 py-4"><StatusBadge status={row.status} /></td></tr>)}</tbody></table>
                  </div>
                </CardContent>
              </Card>
            )}

          </div>

          {activeNav === "Pengajuan Barang" && (
            <div className="py-7 space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <CardTitle className="text-base text-slate-900">Form Pengajuan Barang (Pengajuan Barang)</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Ajukan kebutuhan barang operasional untuk cabang Puri atau HOB.</p>
                  </div>
                  <Button type="button" onClick={() => {
                    setItemError("");
                    if (!itemName.trim() || !room.trim() || !price.trim()) {
                      setItemError("Nama barang, ruangan, dan harga wajib diisi.");
                      return;
                    }
                    const qty = parseInt(quantity, 10);
                    if (isNaN(qty) || qty <= 0) {
                      setItemError("Kuantitas harus berupa angka positif.");
                      return;
                    }
                    if (isLive) {
                      requestItemMutation.mutate({
                        itemName: itemName.trim(),
                        description: itemDesc.trim(),
                        branch,
                        room: room.trim(),
                        quantity: qty,
                        price: price.trim(),
                      });
                    } else {
                      setItemSubmitted(true);
                    }
                  }} className="bg-[#17233d] text-white hover:bg-[#223252]">
                    Kirim Pengajuan
                  </Button>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  {itemSubmitted ? (
                    <div className="py-8 text-center">
                      <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                      <h3 className="mt-3 text-lg font-semibold text-slate-900">Pengajuan Barang Berhasil Dikirim</h3>
                      <p className="mt-1 text-sm text-slate-500">Admin terkait akan meninjau permintaan Anda untuk cabang {branch}.</p>
                      <Button type="button" onClick={() => setItemSubmitted(false)} className="mt-4 bg-[#17233d] text-white">Ajukan Barang Lain</Button>
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Nama Barang</label>
                        <Input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="Contoh: Kertas A4 / Toner Printer" className="h-11 border-slate-200" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Cabang</label>
                        <select value={branch} onChange={(e) => setBranch(e.target.value as "Puri" | "HOB" | "LOT")} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-amber-400">
                          <option value="Puri">Puri</option>
                          <option value="HOB">HOB</option>
                          <option value="LOT">LOT</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Ruangan</label>
                        <Input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Contoh: Ruang Kasir / Admin" className="h-11 border-slate-200" />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Kuantitas</label>
                          <Input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="h-11 border-slate-200" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Estimasi Harga</label>
                          <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Contoh: Rp 250.000" className="h-11 border-slate-200" />
                        </div>
                      </div>
                      <div className="sm:col-span-2 space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Deskripsi / Keperluan</label>
                        <textarea value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} placeholder="Jelaskan spesifikasi atau alasan kebutuhan barang..." className="min-h-24 w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none focus:border-amber-400" />
                      </div>
                      {itemError && <div className="sm:col-span-2 text-sm text-rose-600">{itemError}</div>}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader><CardTitle className="text-base text-slate-900">Riwayat Pengajuan Barang</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-slate-100">
                    {(isLive ? (itemRequestsQuery.data ?? []).map((r) => ({ id: r.id, itemName: r.itemName, branch: r.branch, room: r.room, quantity: r.quantity, price: r.price, status: r.status, date: new Date(r.createdAt).toLocaleDateString("id-ID") })) : [
                      { id: 1, itemName: "Kertas A4 80gsm (5 Rim)", branch: "Puri", room: "Ruang Admin", quantity: 5, price: "Rp 275.000", status: "pending", date: "14 Agu 2026" }
                    ]).map((req) => (
                      <div key={req.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-slate-800">{req.itemName}</p>
                            <Badge className="border-amber-200 bg-amber-50 text-amber-800">{req.branch}</Badge>
                            <Badge variant="outline" className="text-slate-600">{req.room}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">Qty: {req.quantity} unit · Harga: {req.price} · Tanggal: {req.date}</p>
                        </div>
                        <Badge className={req.status === "approved" || req.status === "Disetujui" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : req.status === "rejected" || req.status === "Ditolak" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-amber-200 bg-amber-50 text-amber-700"}>
                          {req.status === "approved" ? "Disetujui" : req.status === "rejected" ? "Ditolak" : "Menunggu Persetujuan"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          <footer className="border-t border-amber-100 py-5 text-xs text-slate-400">{isLive ? "Data absensi dan cuti dimuat dari akun Anda." : "Data terakhir diperbarui oleh Admin pada 15 Agustus 2026, 08:20 WIB. Mode demo aktif."}</footer>
        </main>
      </div>

      {showLeaveForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl border border-amber-200 bg-[#fffdf8] p-6 shadow-2xl sm:rounded-3xl sm:p-8">
            <div className="flex items-start justify-between gap-4"><div><p className="text-sm font-medium text-amber-700">Pengajuan baru</p><h2 className="mt-1 text-2xl font-semibold text-slate-950">Ajukan cuti</h2></div><button type="button" onClick={() => setShowLeaveForm(false)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button></div>
            {leaveSubmitted ? (
              <div className="py-10 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" /><h3 className="mt-4 text-lg font-semibold text-slate-900">{isLive ? "Pengajuan berhasil dikirim" : "Pengajuan tersimpan di mockup"}</h3><p className="mt-2 text-sm text-slate-500">{isLive ? "Admin akan memeriksa pengajuan Anda. Statusnya dapat dipantau di portal." : "Pada sistem produksi, pengajuan ini akan masuk ke antrean persetujuan Admin."}</p><Button type="button" onClick={() => { setLeaveSubmitted(false); setShowLeaveForm(false); }} className="mt-6 bg-[#17233d] text-white hover:bg-[#223252]">Kembali ke portal</Button></div>
            ) : (
              <div className="mt-7 space-y-5"><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="leave-start">Mulai</Label><div className="relative"><CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input id="leave-start" type="date" value={leaveStart} onChange={(event) => setLeaveStart(event.target.value)} className="h-11 border-slate-200 pl-10" /></div></div><div className="space-y-2"><Label htmlFor="leave-end">Selesai</Label><div className="relative"><CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input id="leave-end" type="date" value={leaveEnd} onChange={(event) => setLeaveEnd(event.target.value)} className="h-11 border-slate-200 pl-10" /></div></div></div><div className="space-y-2"><Label htmlFor="leave-reason">Keperluan</Label><textarea id="leave-reason" value={leaveReason} onChange={(event) => setLeaveReason(event.target.value)} className="min-h-28 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100" /></div><div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3 text-xs leading-5 text-slate-600"><span className="font-semibold text-slate-800">Ringkasan:</span> {leaveDayCount} hari cuti akan diajukan. Saldo setelah disetujui menjadi {Math.max(0, leaveBalance - leaveDayCount)} hari.</div>{leaveError && <p className="text-sm text-rose-600">{leaveError}</p>}<Button type="button" disabled={requestLeaveMutation.isPending} onClick={submitLeave} className="h-11 w-full bg-[#17233d] text-white hover:bg-[#223252]">{requestLeaveMutation.isPending ? "Mengirim..." : "Kirim pengajuan"} <ArrowRight className="ml-2 h-4 w-4" /></Button></div>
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
