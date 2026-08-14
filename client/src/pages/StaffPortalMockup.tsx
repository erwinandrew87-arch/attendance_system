import React, { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  Users,
  CalendarDays,
  FileText,
  Package,
  ClipboardList,
  CheckCircle2,
  AlertCircle,
  LogOut,
  LogIn,
  Search,
  Plus,
  ChevronDown,
  ChevronRight,
  MessageSquare,
  ShieldCheck,
  Building2,
  MapPin,
  Clock,
  ArrowRight,
  Fingerprint,
  Sparkles,
  X,
  Send,
  Building,
  Briefcase
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

const attendanceRows = [
  { date: "Sen, 11 Agu", in: "08:01", out: "17:05", total: "9j 04m", status: "Hadir" },
  { date: "Sel, 12 Agu", in: "07:55", out: "17:10", total: "9j 15m", status: "Hadir" },
  { date: "Rab, 13 Agu", in: "08:15", out: "16:50", total: "8j 35m", status: "Hadir" },
  { date: "Kam, 14 Agu", in: "08:02", out: "17:06", total: "9j 04m", status: "Hadir" },
  { date: "Jum, 15 Agu", in: "08:00", out: "-", total: "Belum lengkap", status: "Hadir" }
];

const weeklyBars = [
  { day: "Sen", label: "9j 04m", height: "85%" },
  { day: "Sel", label: "9j 15m", height: "92%" },
  { day: "Rab", label: "8j 35m", height: "78%" },
  { day: "Kam", label: "9j 04m", height: "85%" },
  { day: "Jum", label: "Aktif", height: "60%" }
];

function LoginMockup({ onStaffLogin }: { onStaffLogin?: () => void }) {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const [accessCode, setAccessCode] = useState("");
  const [loginError, setLoginError] = useState("");
  const [showDemoHint, setShowDemoHint] = useState(false);

  const staffLoginMutation = trpc.attendance.staffLogin.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        if (role === "admin") {
          setLocation("/admin");
        } else {
          if (onStaffLogin) {
            onStaffLogin();
          } else {
            setLocation("/staff");
          }
        }
      }
    },
    onError: (err) => {
      setLoginError(err.message || "Kode akses tidak valid atau belum terdaftar.");
    },
  });

  const submitLogin = () => {
    setLoginError("");
    const code = accessCode.trim();
    if (!code) {
      setLoginError("Masukkan kode akses terlebih dahulu.");
      return;
    }
    staffLoginMutation.mutate({ accessCode: code });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-[#17233d] to-slate-950 font-sans text-slate-100 flex items-center justify-center p-4">
      <main className="w-full max-w-md">
        <div className="overflow-hidden rounded-3xl border border-amber-500/20 bg-white/95 text-slate-900 shadow-2xl backdrop-blur-xl">
          <section className="p-8 sm:p-10">
            <div className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#17233d] text-amber-400 shadow-lg shadow-slate-900/20">
                <Building2 className="h-8 w-8" />
              </div>
              <h1 className="mt-5 text-xl font-bold tracking-tight text-slate-950">PORTAL KARYAWAN</h1>
              <p className="mt-1 text-sm font-semibold tracking-wide text-amber-800">Puri Intergen Church</p>
              <p className="mt-1 text-xs text-slate-500">Fulltimer Attendance & Operations System</p>
            </div>

            <div className="mt-8 space-y-6">
              <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
                <button type="button" onClick={() => { setRole("staff"); setAccessCode("STF-001"); setLoginError(""); }} className={`rounded-xl py-2.5 text-xs font-semibold transition ${role === "staff" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
                  Portal Staff
                </button>
                <button type="button" onClick={() => { setRole("admin"); setAccessCode("ADM-001"); setLoginError(""); }} className={`rounded-xl py-2.5 text-xs font-semibold transition ${role === "admin" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
                  Portal Admin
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
                <Button type="button" variant="outline" className="h-12 w-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={() => window.location.href = "/api/oauth/login"}>
                  Lanjutkan dengan email kerja
                </Button>
              </div>

              {loginError && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700" role="alert">{loginError}</div>}

              {showDemoHint && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm leading-6 text-slate-600">
                  <div className="flex items-start gap-3">
                    <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
                    <p>
                      Ini adalah mockup. Untuk melihat tampilan portal, gunakan tombol di bagian atas atau <button type="button" className="font-semibold text-amber-800 underline underline-offset-2" onClick={() => setLocation("/staff")}>buka Portal Staff</button>.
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
  const { user, loading: authLoading, logout } = useAuth();
  const [, setLocation] = useLocation();
  const isLive = Boolean(user) && !authLoading;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("Ringkasan");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Tugas: true,
    Absensi: true,
    Operasional: true,
  });
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveSubmitted, setLeaveSubmitted] = useState(false);
  const [leaveStart, setLeaveStart] = useState("2026-08-18");
  const [leaveEnd, setLeaveEnd] = useState("2026-08-19");
  const [leaveReason, setLeaveReason] = useState("Keperluan keluarga");
  const [leaveError, setLeaveError] = useState("");
  const [periodStart, setPeriodStart] = useState("2026-08-01");
  const [periodEnd, setPeriodEnd] = useState("2026-08-31");
  const [taskCalendarMonth, setTaskCalendarMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const utils = trpc.useUtils();
  const attendanceQuery = trpc.attendance.getMyAttendance.useQuery(
    { startDate: periodStart, endDate: periodEnd },
    { enabled: isLive, retry: false },
  );
  const leaveQuery = trpc.attendance.getLeaveRequests.useQuery(undefined, { enabled: isLive, retry: false });
  const itemRequestsQuery = trpc.attendance.getItemRequests.useQuery(undefined, { enabled: isLive, retry: false });
  const staffTaskRange = useMemo(() => {
    const [year, month] = taskCalendarMonth.split("-").map(Number);
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return { startDate: `${taskCalendarMonth}-01`, endDate: `${taskCalendarMonth}-${String(lastDay).padStart(2, "0")}` };
  }, [taskCalendarMonth]);
  const staffTasksQuery = trpc.tasks.listTasks.useQuery(staffTaskRange, { enabled: isLive, retry: false });
  const taskCategoriesQuery = trpc.tasks.listCategories.useQuery(undefined, { enabled: isLive, retry: false });

  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskCategoryId, setTaskCategoryId] = useState("");
  const [taskDueDate, setTaskDueDate] = useState(() => `${new Date().toISOString().slice(0, 10)} 17:00`);
  const [taskPriority, setTaskPriority] = useState<"Rendah" | "Sedang" | "Tinggi" | "Darurat">("Sedang");
  const [taskError, setTaskError] = useState("");
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [activityDate, setActivityDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [activityTitle, setActivityTitle] = useState("");
  const [activityNotes, setActivityNotes] = useState("");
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
  const createTaskMutation = trpc.tasks.createTask.useMutation({
    onSuccess: async () => {
      setTaskTitle("");
      setTaskDescription("");
      setTaskCategoryId("");
      setTaskError("");
      await utils.tasks.listTasks.invalidate();
      alert("Selamat, tugas Anda telah berhasil dikirim.");
      setActiveNav("Daftar Tugas");
    },
    onError: (error) => setTaskError(error.message),
  });
  const addActivityMutation = trpc.tasks.addActivity.useMutation({
    onSuccess: async () => {
      setActivityModalOpen(false);
      setActivityTitle("");
      setActivityNotes("");
      await utils.tasks.listActivities.invalidate();
      alert("Aktivitas berhasil ditambahkan ke tugas.");
    },
    onError: (error) => alert(error.message),
  });
  const submitDoneMutation = trpc.tasks.submitDoneTask.useMutation({
    onSuccess: async () => {
      await utils.tasks.listTasks.invalidate();
      alert("Tugas telah dikirim ke atasan untuk direview.");
    },
    onError: (error) => alert(error.message),
  });

  const submitTask = () => {
    setTaskError("");
    const categoryId = Number(taskCategoryId || taskCategoriesQuery.data?.[0]?.id);
    if (!taskTitle.trim()) return setTaskError("Nama tugas wajib diisi.");
    if (!Number.isInteger(categoryId) || categoryId <= 0) return setTaskError("Pilih kategori tugas terlebih dahulu.");
    if (!taskDueDate) return setTaskError("Estimasi waktu selesai wajib diisi.");
    createTaskMutation.mutate({
      title: taskTitle.trim(),
      description: taskDescription.trim() || undefined,
      categoryId,
      dueDate: taskDueDate,
      priority: taskPriority,
    });
  };

  const openActivityModal = (taskId: number) => {
    setSelectedTaskId(taskId);
    setActivityDate(new Date().toISOString().slice(0, 10));
    setActivityTitle("");
    setActivityNotes("");
    setActivityModalOpen(true);
  };

  const submitActivity = () => {
    if (!selectedTaskId || !activityTitle.trim() || !activityDate) {
      alert("Tanggal dan judul aktivitas wajib diisi.");
      return;
    }
    addActivityMutation.mutate({
      taskId: selectedTaskId,
      activityDate,
      activityTitle: activityTitle.trim(),
      notes: activityNotes.trim() || undefined,
    });
  };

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
    requestLeaveMutation.mutate({
      startDate: leaveStart,
      endDate: leaveEnd,
      reason: leaveReason,
    });
  };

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
  const liveRequests = leaveQuery.data ?? [];
  const latestRequest = liveRequests[0];
  const requestStatus = latestRequest?.status || "pending";
  const requestStatusLabel = requestStatus === "approved" ? "Disetujui Admin" : requestStatus === "rejected" ? "Ditolak Admin" : "Menunggu Persetujuan";
  const requestPeriod = latestRequest ? `${latestRequest.startDate} s.d. ${latestRequest.endDate}` : "18–19 Agustus 2026";
  const requestReason = latestRequest?.reason || "Ajukan cuti melalui formulir di portal.";
  const leaveDayCount = Math.max(1, Math.floor((Date.parse(leaveEnd) - Date.parse(leaveStart)) / 86400000) + 1);
  const liveProfileMapped = attendanceQuery.data?.profileMapped === true;
  const liveDatasetAvailable = attendanceQuery.data?.datasetAvailable === true;
  const demoStaffTasks = [{ id: "demo-task-1", title: "Penyusunan Laporan Bulanan PIC", description: "Kompilasi laporan kegiatan bulan berjalan.", dueDate: "2026-08-25 17:00", priority: "Sedang", status: "Dalam Proses", staffName: displayName, isRecurring: 0 }];
  const staffTasks = isLive ? (staffTasksQuery.data ?? []) : demoStaffTasks;
  const staffCalendarCells = useMemo(() => {
    const [year, month] = taskCalendarMonth.split("-").map(Number);
    const firstDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const byDate = new Map<string, any[]>();
    for (const task of staffTasks) {
      const key = task.dueDate.slice(0, 10);
      byDate.set(key, [...(byDate.get(key) ?? []), task]);
    }
    return { lastDay, leading: (firstDay + 6) % 7, byDate };
  }, [staffTasks, taskCalendarMonth]);

  const toggleGroup = (groupName: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  const canManageInventory = isLive ? (attendanceQuery.data as any)?.canManageInventory === true : true;
  const operationalItems = canManageInventory ? ["Inventaris", "Pengajuan Barang"] : ["Pengajuan Barang"];

  const navGroups = [
    {
      group: "Tugas",
      items: ["Tambah Tugas", "Daftar Tugas", "Kalender Tugas", "Chat"]
    },
    {
      group: "Absensi",
      items: ["Kehadiran", "Pengajuan Cuti", "Status Pengajuan"]
    },
    {
      group: "Operasional",
      items: operationalItems
    }
  ];

  const pendingCount = isLive ? liveRequests.filter((r) => r.status === "pending").length : 1;

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      setMobileMenuOpen(false);
      setLocation("/");
    }
  };

  return (
    <div className="min-h-screen bg-[#fffdf8] font-sans text-slate-800">
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-amber-200/60 bg-[#fffdf8]/90 px-4 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="rounded-lg p-2 text-slate-600 hover:bg-amber-100/50 xl:hidden">
            <Users className="h-5 w-5" />
          </button>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17233d] text-amber-400">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900">Portal Karyawan</h1>
            <p className="text-[11px] font-medium text-amber-800">Puri Intergen Church</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold text-slate-900">{displayName}</p>
            <p className="text-[11px] text-slate-500">Fulltimer Staff</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 font-semibold text-amber-900">
            {displayName.charAt(0)}
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col overflow-y-auto border-r border-amber-200/60 bg-[#fffdf8] p-6 transition-transform duration-200 xl:sticky xl:top-16 xl:h-[calc(100vh-4rem)] xl:translate-x-0 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center justify-between pb-6 xl:hidden">
            <span className="font-bold text-slate-900">Menu Navigasi</span>
            <button type="button" onClick={() => setMobileMenuOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
          </div>

          <nav className="space-y-4">
            <button type="button" onClick={() => { setActiveNav("Ringkasan"); setMobileMenuOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${activeNav === "Ringkasan" ? "bg-[#17233d] text-white shadow-md shadow-slate-900/10" : "text-slate-700 hover:bg-amber-100/50"}`}>
              <ClipboardList className="h-4 w-4" /> Ringkasan
            </button>

            {navGroups.map((group) => {
              const isOpen = openGroups[group.group] ?? true;
              return (
                <div key={group.group} className="rounded-2xl border border-amber-100 bg-white/60 p-2">
                  <button type="button" onClick={() => toggleGroup(group.group)} className="flex w-full items-center justify-between px-3 py-2 text-xs font-bold uppercase tracking-wider text-amber-900 hover:bg-amber-50 rounded-xl">
                    <span>{group.group}</span>
                    {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                  {isOpen && (
                    <div className="mt-1 space-y-1 pl-2">
                      {group.items.map((item) => (
                        <button key={item} type="button" onClick={() => { setActiveNav(item); setMobileMenuOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${activeNav === item ? "bg-amber-200/80 font-semibold text-slate-950" : "text-slate-600 hover:bg-amber-50 hover:text-slate-900"}`}>
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-600" /> {item}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <button type="button" onClick={() => { setActiveNav("Riwayat"); setMobileMenuOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${activeNav === "Riwayat" ? "bg-[#17233d] text-white shadow-md shadow-slate-900/10" : "text-slate-700 hover:bg-amber-100/50"}`}>
              <FileText className="h-4 w-4" /> Riwayat
            </button>
          </nav>

          <div className="sticky bottom-0 z-10 mt-auto bg-[#fffdf8] pt-8">
            <div className="mb-3 rounded-2xl border border-amber-100 bg-amber-50/60 p-3 text-xs leading-5 text-slate-500">
              <div className="mb-1 flex items-center gap-2 font-semibold text-slate-800"><ShieldCheck className="h-4 w-4 text-amber-700" />Akses Staff aman</div>
              <p>Keluar dari portal setelah selesai menggunakan sistem.</p>
            </div>
            <button type="button" onClick={() => { void handleLogout(); }} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700">
              <LogOut className="h-4 w-4" /> Keluar dari portal
            </button>
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-8">
          {activeNav === "Tambah Tugas" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader><CardTitle className="text-base text-slate-900">Tambah Tugas Baru</CardTitle><p className="mt-1 text-xs text-slate-500">Isi detail pekerjaan, kategori, estimasi tanggal selesai, dan tingkat prioritas.</p></CardHeader>
                <CardContent className="space-y-4 p-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2"><Label htmlFor="staff-task-title">Nama Tugas</Label><Input id="staff-task-title" placeholder="Contoh: Penyusunan Laporan Bulanan PIC" value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} className="h-11 border-slate-200" /></div>
                    <div className="space-y-2">
                      <Label htmlFor="staff-task-category">Kategori & Sub Kategori</Label>
                      <select id="staff-task-category" value={taskCategoryId} onChange={(event) => setTaskCategoryId(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none">
                        <option value="">Pilih kategori</option>
                        {(taskCategoriesQuery.data ?? []).map((category) => <option key={category.id} value={category.id}>{category.categoryName} — {category.subCategoryName}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2"><Label htmlFor="staff-task-due">Estimasi Waktu Selesai</Label><Input id="staff-task-due" type="datetime-local" value={taskDueDate.replace(" ", "T")} onChange={(event) => setTaskDueDate(event.target.value.replace("T", " "))} className="h-11 border-slate-200" /></div>
                    <div className="space-y-2">
                      <Label htmlFor="staff-task-priority">Tingkat Prioritas</Label>
                      <select id="staff-task-priority" value={taskPriority} onChange={(event) => setTaskPriority(event.target.value as typeof taskPriority)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none">
                        <option value="Darurat">Darurat</option>
                        <option value="Tinggi">Tinggi</option>
                        <option value="Sedang">Sedang</option>
                        <option value="Rendah">Rendah</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2 space-y-2"><Label htmlFor="staff-task-description">Deskripsi Pekerjaan</Label><textarea id="staff-task-description" placeholder="Tuliskan rincian tugas secara lengkap..." value={taskDescription} onChange={(event) => setTaskDescription(event.target.value)} className="min-h-28 w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none" /></div>
                  </div>
                  {taskError && <p className="text-sm text-rose-600">{taskError}</p>}
                  <Button type="button" disabled={createTaskMutation.isPending} onClick={submitTask} className="mt-2 bg-[#17233d] text-white hover:bg-[#223252]">{createTaskMutation.isPending ? "Mengirim..." : "Kirim Tugas"}</Button>
                </CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Daftar Tugas" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="text-base text-slate-900">Daftar Tugas Saya</CardTitle><p className="mt-1 text-xs text-slate-500">Tugas yang diberikan Admin, termasuk tugas rutin yang sudah dibuat untuk periode ini.</p></div><Button type="button" onClick={() => setActiveNav("Tambah Tugas")} className="bg-[#17233d] text-white">Tambah Tugas</Button></CardHeader>
                <CardContent className="space-y-4">
                  {staffTasks.length === 0 ? <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/40 p-8 text-center text-sm text-slate-500">Belum ada tugas pada bulan yang dipilih.</div> : staffTasks.map((task: any) => (
                    <div key={task.id} className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-900">{task.title}</h3><Badge className="border-amber-200 bg-amber-50 text-amber-800">{task.priority}</Badge>{task.isRecurring ? <Badge className="border-violet-200 bg-violet-50 text-violet-700">Rutin</Badge> : null}</div><p className="mt-1 text-xs text-slate-500">Deadline: {task.dueDate.replace(" ", " · ")}</p>{task.description ? <p className="mt-2 text-sm text-slate-600">{task.description}</p> : null}</div>
                        <Badge className={task.status === "Selesai" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-blue-200 bg-blue-50 text-blue-700"}>{task.status}</Badge>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
                        <Button type="button" variant="outline" size="sm" onClick={() => typeof task.id === "number" ? openActivityModal(task.id) : alert("Silakan login untuk menyimpan aktivitas ke sistem.")}>+ Tambah Aktivitas</Button>
                        <Button type="button" variant="outline" size="sm" disabled={submitDoneMutation.isPending || typeof task.id !== "number"} onClick={() => typeof task.id === "number" && submitDoneMutation.mutate({ id: task.id })}>{submitDoneMutation.isPending ? "Mengirim..." : "Submit Done"}</Button>
                        <Button type="button" variant="ghost" size="sm" className="text-rose-600 hover:bg-rose-50" onClick={() => alert("Permintaan hapus dikirim ke Admin.")}>Request Hapus</Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Kalender Tugas" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-col gap-3 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="text-base text-slate-900">Kalender Tugas Saya</CardTitle><p className="mt-1 text-xs text-slate-500">Tugas rutin akan dibuat otomatis pada hari dan jam yang ditentukan Admin.</p></div><Input type="month" value={taskCalendarMonth} onChange={(event) => setTaskCalendarMonth(event.target.value)} className="h-10 w-full border-slate-200 sm:w-44" /></CardHeader>
                <CardContent className="p-4"><div className="mb-3 grid grid-cols-7 gap-2 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400"><span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span></div><div className="grid grid-cols-7 gap-2">{Array.from({ length: staffCalendarCells.leading }).map((_, index) => <div key={`staff-empty-${index}`} className="min-h-24 rounded-xl bg-slate-50/50" />)}{Array.from({ length: staffCalendarCells.lastDay }).map((_, index) => { const day = index + 1; const dateKey = `${taskCalendarMonth}-${String(day).padStart(2, "0")}`; const dayTasks = staffCalendarCells.byDate.get(dateKey) ?? []; return <div key={dateKey} className="min-h-24 rounded-xl border border-slate-100 bg-white p-2"><p className="text-xs font-semibold text-slate-500">{day}</p><div className="mt-1 space-y-1">{dayTasks.slice(0, 3).map((task: any) => <div key={task.id} className="rounded-lg bg-amber-50 px-2 py-1 text-[10px] leading-4 text-amber-900" title={task.title}><p className="truncate font-semibold">{task.title}</p><p className="truncate text-amber-700">{task.dueDate.slice(11)}</p></div>)}{dayTasks.length > 3 && <p className="text-[10px] text-slate-400">+{dayTasks.length - 3} tugas lain</p>}</div></div>; })}</div></CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Chat" && (() => {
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
                <CardHeader><CardTitle className="text-base text-slate-900">Kehadiran Hari Ini & Kemarin</CardTitle><p className="mt-1 text-xs text-slate-500">Data absensi langsung dari sistem pencatatan gereja.</p></CardHeader>
                <CardContent className="space-y-4 p-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-5">
                      <p className="text-xs font-semibold text-emerald-800">Check-In Hari Ini</p>
                      <p className="mt-2 text-3xl font-bold text-slate-900">{currentCheckIn}</p>
                      <p className="mt-1 text-xs text-emerald-700">Tercatat tepat waktu pukul 08:00 WIB</p>
                    </div>
                    <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-5">
                      <p className="text-xs font-semibold text-blue-800">Check-Out Terakhir / Kemarin</p>
                      <p className="mt-2 text-3xl font-bold text-slate-900">{latestCheckOut}</p>
                      <p className="mt-1 text-xs text-blue-700">{latestCheckOutLabel}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Pengajuan Cuti" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div><CardTitle className="text-base text-slate-900">Formulir Pengajuan Cuti</CardTitle><p className="mt-1 text-xs text-slate-500">Ajukan cuti tahunan atau izin khusus kepada Admin.</p></div>
                  <Button type="button" onClick={() => setShowLeaveForm(true)} className="bg-[#17233d] text-white">Ajukan Cuti Baru</Button>
                </CardHeader>
              </Card>
            </div>
          )}

          {activeNav === "Status Pengajuan" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader><CardTitle className="text-base text-slate-900">Status & Riwayat Pengajuan Cuti</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                        <tr><th className="px-5 py-3 font-semibold">Periode</th><th className="px-5 py-3 font-semibold">Keperluan</th><th className="px-5 py-3 font-semibold">Jenis</th><th className="px-5 py-3 font-semibold">Status</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr><td className="px-5 py-4 text-slate-700">{requestPeriod}</td><td className="px-5 py-4 font-medium text-slate-800">{requestReason}</td><td className="px-5 py-4 text-slate-600">Cuti Tahunan</td><td className="px-5 py-4"><Badge className="border-amber-200 bg-amber-50 text-amber-700">{requestStatusLabel}</Badge></td></tr>
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Inventaris" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader><CardTitle className="text-base text-slate-900">Inventaris Cabang (Opname Staff)</CardTitle><p className="mt-1 text-xs text-slate-500">Anda memiliki izin opname untuk mencatat atau menambahkan barang baru tanpa hak hapus.</p></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2"><Label>Nama Barang</Label><Input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="Contoh: Proyektor Epson" className="h-11 border-slate-200" /></div>
                    <div className="space-y-2"><Label>Cabang</Label><select value={branch} onChange={(e) => setBranch(e.target.value as any)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none"><option value="Puri">Puri</option><option value="HOB">HOB</option><option value="LOT">LOT</option></select></div>
                    <div className="space-y-2"><Label>Ruangan</Label><Input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Contoh: Ruang Utama" className="h-11 border-slate-200" /></div>
                    <div className="space-y-2"><Label>Keterangan / Serial</Label><Input value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} placeholder="Nomor seri atau kondisi" className="h-11 border-slate-200" /></div>
                  </div>
                  <Button type="button" onClick={() => { if (!itemName) { alert("Nama barang wajib diisi."); return; } alert("Barang inventaris berhasil dicatat / ditambahkan."); setItemName(""); setItemDesc(""); setRoom(""); }} className="bg-[#17233d] text-white hover:bg-[#223252]">Simpan Inventaris (Opname)</Button>
                </CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Pengajuan Barang" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader><CardTitle className="text-base text-slate-900">Pengajuan Pengadaan Barang</CardTitle><p className="mt-1 text-xs text-slate-500">Ajukan kebutuhan fasilitas atau barang baru untuk cabang Puri, HOB, atau LOT.</p></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2"><Label>Nama Barang</Label><Input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="Contoh: Wireless Mic Shure" className="h-11 border-slate-200" /></div>
                    <div className="space-y-2"><Label>Cabang Tujuan</Label><select value={branch} onChange={(e) => setBranch(e.target.value as any)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none"><option value="Puri">Puri</option><option value="HOB">HOB</option><option value="LOT">LOT</option></select></div>
                    <div className="space-y-2"><Label>Ruangan</Label><Input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Contoh: Studio Musik" className="h-11 border-slate-200" /></div>
                    <div className="space-y-2"><Label>Kuantitas & Estimasi Harga</Label><div className="grid grid-cols-2 gap-2"><Input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Qty" className="h-11 border-slate-200" /><Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Rp Estimasi" className="h-11 border-slate-200" /></div></div>
                  </div>
                  <Button type="button" onClick={() => { if (!itemName) { alert("Nama barang wajib diisi."); return; } alert("Pengajuan barang berhasil dikirim ke Admin."); setItemName(""); }} className="bg-[#17233d] text-white hover:bg-[#223252]">Kirim Pengajuan Barang</Button>
                </CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Riwayat" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader><CardTitle className="text-base text-slate-900">Riwayat Aktivitas & Kehadiran</CardTitle><p className="mt-1 text-xs text-slate-500">Rekapitulasi lengkap seluruh catatan Anda di sistem.</p></CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                        <tr><th className="px-5 py-3 font-semibold">Tanggal</th><th className="px-5 py-3 font-semibold">Check In</th><th className="px-5 py-3 font-semibold">Check Out</th><th className="px-5 py-3 font-semibold">Durasi</th><th className="px-5 py-3 font-semibold">Status</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {rows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-amber-50/40">
                            <td className="px-5 py-4 font-medium text-slate-900">{row.date}</td>
                            <td className="px-5 py-4 text-slate-700">{row.in}</td>
                            <td className="px-5 py-4 text-slate-700">{row.out}</td>
                            <td className="px-5 py-4 text-slate-600">{row.total}</td>
                            <td className="px-5 py-4"><StatusBadge status={row.status} /></td>
                          </tr>
                        ))}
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
                <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-slate-500">Sisa cuti tahunan</span><span className="rounded-xl bg-amber-50 p-2 text-amber-700"><CalendarDays className="h-4 w-4" /></span></div><p className="text-2xl font-semibold text-slate-950">{leaveBalance} <span className="text-sm font-normal text-slate-500">hari</span></p><p className="mt-1 text-xs text-slate-500">Dari total 12 hari</p></CardContent></Card>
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
                  </CardContent>
                </Card>

                <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                  <CardHeader className="border-b border-slate-100 pb-4"><CardTitle className="text-base text-slate-900">Pengumuman & Jadwal</CardTitle><p className="mt-1 text-xs text-slate-500">Agenda penting gereja minggu ini</p></CardHeader>
                  <CardContent className="space-y-4 p-5">
                    <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
                      <p className="text-xs font-semibold text-amber-900">Briefing Fulltimer & Doa Pagi</p>
                      <p className="mt-1 text-xs text-slate-600">Setiap Senin, pukul 08:30 WIB di Ruang Utama.</p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-white p-4">
                      <p className="text-xs font-semibold text-slate-900">Batas Submit Laporan KPI</p>
                      <p className="mt-1 text-xs text-slate-600">Jumat, 22 Agustus 2026 pukul 17:00 WIB.</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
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

      {activityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-slate-900">Tambah Aktivitas Tugas</h3>
            <p className="mt-1 text-xs text-slate-500">Catat progres pekerjaan harian untuk tugas ini.</p>
            <div className="mt-4 space-y-4">
              <div className="space-y-2">
                <Label>Tanggal Aktivitas</Label>
                <Input type="date" value={activityDate} onChange={(e) => setActivityDate(e.target.value)} className="h-11 border-slate-200" />
              </div>
              <div className="space-y-2">
                <Label>Judul Aktivitas</Label>
                <Input placeholder="Contoh: Meeting konsep awal bersama tim" value={activityTitle} onChange={(e) => setActivityTitle(e.target.value)} className="h-11 border-slate-200" />
              </div>
              <div className="space-y-2">
                <Label>Catatan / Keterangan</Label>
                <textarea placeholder="Tuliskan catatan progres atau hasil diskusi..." value={activityNotes} onChange={(e) => setActivityNotes(e.target.value)} className="min-h-24 w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none" />
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setActivityModalOpen(false)}>Batal</Button>
              <Button type="button" disabled={addActivityMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]" onClick={submitActivity}>{addActivityMutation.isPending ? "Menyimpan..." : "Simpan Aktivitas"}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StaffPortalMockup() {
  const [location] = useLocation();
  const [staffLoggedIn, setStaffLoggedIn] = useState(false);
  return staffLoggedIn ? <StaffPortalDashboard /> : <LoginMockup onStaffLogin={() => setStaffLoggedIn(true)} />;
}
