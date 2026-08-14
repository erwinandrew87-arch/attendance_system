import { useMemo, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import SacredGeometryBackground from "@/components/SacredGeometryBackground";
import AttendanceUploader from "@/components/AttendanceUploader";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileBarChart,
  FileSpreadsheet,
  FileCheck2,
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  Menu,
  MoreHorizontal,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  UsersRound,
  WalletCards,
  X,
} from "lucide-react";

const attendanceTrend = [
  { label: "Sen", value: 91, present: "27/30" },
  { label: "Sel", value: 94, present: "28/30" },
  { label: "Rab", value: 86, present: "26/30" },
  { label: "Kam", value: 97, present: "29/30" },
  { label: "Jum", value: 90, present: "27/30" },
  { label: "Sab", value: 74, present: "14/19" },
];

const staffPerformance = [
  { name: "Dimas Pratama", role: "Operations", initials: "DP", attendance: "96%", late: 1, incomplete: 0, trend: "up", tone: "emerald" },
  { name: "Alya Rahmawati", role: "Marketing", initials: "AR", attendance: "92%", late: 2, incomplete: 1, trend: "up", tone: "emerald" },
  { name: "Sinta Maharani", role: "Finance", initials: "SM", attendance: "88%", late: 4, incomplete: 2, trend: "down", tone: "amber" },
  { name: "Rafi Nugraha", role: "Engineering", initials: "RN", attendance: "81%", late: 6, incomplete: 3, trend: "down", tone: "rose" },
];

const attendanceRows = [
  { date: "15 Agu 2026", staff: "Alya Rahmawati", id: "STF-001", in: "08:01", out: "17:06", status: "Hadir" },
  { date: "15 Agu 2026", staff: "Dimas Pratama", id: "STF-002", in: "07:52", out: "17:11", status: "Hadir" },
  { date: "15 Agu 2026", staff: "Sinta Maharani", id: "STF-003", in: "08:24", out: "17:02", status: "Terlambat" },
  { date: "15 Agu 2026", staff: "Rafi Nugraha", id: "STF-004", in: "08:10", out: "—", status: "Belum checkout" },
  { date: "15 Agu 2026", staff: "Nadia Putri", id: "STF-005", in: "—", out: "—", status: "Tidak hadir" },
];

const leaveRequests = [
  { id: 1, name: "Alya Rahmawati", initials: "AR", type: "Cuti keluarga", period: "18–19 Agustus 2026", days: "2 hari", submitted: "12 Agu 2026", reason: "Menghadiri acara keluarga." },
  { id: 2, name: "Rafi Nugraha", initials: "RN", type: "Cuti tahunan", period: "25–27 Agustus 2026", days: "3 hari", submitted: "13 Agu 2026", reason: "Keperluan pribadi." },
  { id: 3, name: "Nadia Putri", initials: "NP", type: "Cuti sakit", period: "15 Agustus 2026", days: "1 hari", submitted: "15 Agu 2026", reason: "Pemulihan kesehatan." },
];

const navItems = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Upload CSV Absensi", icon: FileSpreadsheet },
  { label: "Manajemen Karyawan", icon: UsersRound },
  { label: "Absensi Staff", icon: Clock3 },
  { label: "Performa", icon: BarChart3 },
  { label: "Persetujuan Cuti", icon: FileCheck2, count: 3 },
  { label: "Persetujuan Barang", icon: FileText },
  { label: "Review Tugas & KPI", icon: CheckCircle2 },
  { label: "Inventaris", icon: Package },
  { label: "Kelola Admin", icon: ShieldCheck },
];

function PreviewRibbon({ isLive, accessDenied = false }: { isLive: boolean; accessDenied?: boolean }) {
  const label = isLive ? "Portal Produksi" : accessDenied ? "Akses Admin Diperlukan" : "UI Mockup Preview";
  const detail = isLive ? "Portal Admin — data live dari backend akun admin" : accessDenied ? "Akun ini belum memiliki role Admin / HR" : "Portal Admin — data contoh, belum terhubung ke backend produksi";
  return (
    <div className="fixed inset-x-0 top-0 z-50 border-b border-amber-200/80 bg-[#fff9ed]/95 px-4 py-2 text-xs text-slate-600 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-amber-600" />
          <span className="font-medium text-slate-700">{label}</span>
          <span className="hidden text-slate-400 sm:inline">{detail}</span>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-amber-200 bg-white/70 p-0.5">
          <Link href="/mockup/login"><span className="inline-flex cursor-pointer rounded-full px-2.5 py-1 text-slate-600 transition hover:bg-amber-50">Login</span></Link>
          <Link href="/mockup/staff"><span className="hidden cursor-pointer rounded-full px-2.5 py-1 text-slate-600 transition hover:bg-amber-50 sm:inline-flex">Portal Staff</span></Link>
          <span className="inline-flex rounded-full bg-[#17233d] px-2.5 py-1 font-medium text-white">Portal Admin</span>
        </div>
      </div>
    </div>
  );
}

function SacredMark() {
  return (
    <div className="relative flex h-10 w-10 items-center justify-center rounded-full border border-amber-300/80 bg-amber-50/60">
      <div className="absolute inset-[18%] rounded-full border border-amber-400/70" />
      <div className="absolute h-[48%] w-[48%] rotate-45 rounded-[35%] border border-amber-600/80" />
      <div className="h-1.5 w-1.5 rounded-full bg-amber-600" />
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Hadir: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50",
    Terlambat: "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50",
    "Belum checkout": "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-50",
    "Tidak hadir": "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50",
  };
  return <Badge className={styles[status] ?? "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-50"}>{status}</Badge>;
}

function MetricCard({ icon: Icon, label, value, detail, trend, tone = "gold" }: { icon: typeof UsersRound; label: string; value: string; detail: string; trend?: string; tone?: "gold" | "green" | "blue" | "purple" }) {
  const tones = {
    gold: "bg-amber-50 text-amber-700",
    green: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
    purple: "bg-violet-50 text-violet-700",
  };
  return (
    <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">{label}</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{value}</p>
          </div>
          <div className={`rounded-xl p-2.5 ${tones[tone]}`}><Icon className="h-4 w-4" /></div>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs">
          {trend && <span className={`inline-flex items-center gap-1 font-medium ${trend.startsWith("+") ? "text-emerald-700" : "text-rose-700"}`}>{trend.startsWith("+") ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}{trend}</span>}
          <span className="text-slate-400">{detail}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminPortalMockup() {
  const { user, loading: authLoading, logout } = useAuth();
  const isLiveAdmin = Boolean(user && user.role === "admin") && !authLoading;
  const accessDenied = Boolean(user && user.role !== "admin") && !authLoading;
  const [activeNav, setActiveNav] = useState("Overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [period, setPeriod] = useState("11–15 Agustus 2026");
  const [query, setQuery] = useState("");
  const [requestStates, setRequestStates] = useState<Record<number, "Menunggu" | "Disetujui" | "Ditolak">>({});
  const [toast, setToast] = useState("");
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [demoStaffList, setDemoStaffList] = useState([
    { id: 1, name: "Florence Mareta", divisi: "Pastoral (Kids, Diakonia & Admin), General Affair", jabatan: "Staff", accessCode: "EMP-V7B9SZ", canManageRoomBooking: true, status: "Aktif" },
    { id: 2, name: "Michael Riady Paat", divisi: "Multimedia (Church Branding, Designer)", jabatan: "Staff", accessCode: "EMP-9YDYBV", canManageRoomBooking: false, status: "Aktif" },
    { id: 3, name: "Zakaria Immanuel", divisi: "Community (Admin), Pastoral (Teaching)", jabatan: "Staff", accessCode: "EMP-TV02IS", canManageRoomBooking: false, status: "Aktif" },
    { id: 4, name: "Reynhart Reflando", divisi: "Multimedia (Editor)", jabatan: "Staff", accessCode: "EMP-6E402B", canManageRoomBooking: true, status: "Aktif" },
    { id: 5, name: "Idawanti Grace Purba", divisi: "Pastoral (Kids), Operation (Admin, Purchasing)", jabatan: "Staff", accessCode: "EMP-4N1WXT", canManageRoomBooking: true, status: "Aktif" },
    { id: 6, name: "Liena Setyowati", divisi: "Pastoral (Admin)", jabatan: "Staff", accessCode: "EMP-7MR1MA", canManageRoomBooking: false, status: "Aktif" },
    { id: 7, name: "Setiawan", divisi: "Operation (GA), Humas, Pastoral (Kedukaan)", jabatan: "Staff", accessCode: "EMP-SYX7AU", canManageRoomBooking: false, status: "Aktif" },
    { id: 8, name: "Erwin", divisi: "Operation (IT, Sound, Lighting & Admin)", jabatan: "Staff", accessCode: "EMP-0SZMI5", canManageRoomBooking: true, status: "Aktif" },
  ]);
  const utils = trpc.useUtils();
  const periodInput = useMemo(() => {
    const ranges: Record<string, { startDate: string; endDate: string }> = {
      "11–15 Agustus 2026": { startDate: "2026-08-11", endDate: "2026-08-15" },
      "01–15 Agustus 2026": { startDate: "2026-08-01", endDate: "2026-08-15" },
      "01–31 Juli 2026": { startDate: "2026-07-01", endDate: "2026-07-31" },
    };
    return ranges[period] ?? ranges["11–15 Agustus 2026"];
  }, [period]);
  const analyticsQuery = trpc.attendance.getAdminAnalytics.useQuery(periodInput, { enabled: isLiveAdmin, retry: false });
  const leaveQuery = trpc.attendance.getLeaveRequests.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const itemRequestsQuery = trpc.attendance.getItemRequests.useQuery(undefined, { enabled: isLiveAdmin, retry: false });

  const updateLeaveMutation = trpc.attendance.updateLeaveStatus.useMutation({
    onSuccess: async (_, variables) => {
      await utils.attendance.getLeaveRequests.invalidate();
      setRequestStates((current) => ({ ...current, [variables.requestId]: variables.status === "approved" ? "Disetujui" : "Ditolak" }));
      setToast(variables.status === "approved" ? "Pengajuan cuti disetujui." : "Pengajuan cuti ditolak.");
      window.setTimeout(() => setToast(""), 3000);
    },
    onError: (error) => {
      setToast(error.message);
      window.setTimeout(() => setToast(""), 4000);
    },
  });

  const updateItemMutation = trpc.attendance.updateItemRequestStatus.useMutation({
    onSuccess: async (_, variables) => {
      await utils.attendance.getItemRequests.invalidate();
      setRequestStates((current) => ({ ...current, [variables.requestId + 10000]: variables.status === "approved" ? "Disetujui" : "Ditolak" }));
      setToast(variables.status === "approved" ? "Pengajuan barang disetujui." : "Pengajuan barang ditolak.");
      window.setTimeout(() => setToast(""), 3000);
    },
    onError: (error) => {
      setToast(error.message);
      window.setTimeout(() => setToast(""), 4000);
    },
  });

  const adminsQuery = trpc.attendance.listAdmins.useQuery(undefined, { enabled: isLiveAdmin });
  const [invBranchFilter, setInvBranchFilter] = useState("Semua");
  const [invRoomFilter, setInvRoomFilter] = useState("");
  const [invSearchQuery, setInvSearchQuery] = useState("");
  const [showAddInvModal, setShowAddInvModal] = useState(false);
  const [editingInv, setEditingInv] = useState<any>(null);
  const [demoInventory, setDemoInventory] = useState([
    { id: 1, inventoryCode: "INV-PURI-2026-0001", itemName: "Projector Epson EB-X500", serialNumber: "PRJ-99821", branch: "Puri", room: "Auditorium Utama", description: "Kondisi baik, terpasang di plafon", photoUrl: "" },
    { id: 2, inventoryCode: "INV-HOB-2026-0002", itemName: "Wireless Mic Shure BLX24R", serialNumber: "SHR-44102", branch: "HOB", room: "Studio Musik", description: "Cadangan baterai tersedia", photoUrl: "" },
    { id: 3, inventoryCode: "INV-LOT-2026-0003", itemName: "Meja Kantor L-Shape", serialNumber: "ML-11029", branch: "LOT", room: "Ruang Pastoral", description: "Kayu jati lapis melamin", photoUrl: "" },
  ]);

  const inventoryQuery = trpc.attendance.listInventory.useQuery({ branch: invBranchFilter, room: invRoomFilter, searchQuery: invSearchQuery }, { enabled: isLiveAdmin });
  const addInventoryMutation = trpc.attendance.addInventory.useMutation({
    onSuccess: () => {
      inventoryQuery.refetch();
      setShowAddInvModal(false);
      setToast("Barang inventaris berhasil ditambahkan dengan kode otomatis.");
      window.setTimeout(() => setToast(""), 3000);
    },
    onError: (err) => setToast("Gagal menambah barang: " + err.message),
  });
  const updateInventoryMutation = trpc.attendance.updateInventory.useMutation({
    onSuccess: () => {
      inventoryQuery.refetch();
      setEditingInv(null);
      setToast("Barang inventaris berhasil diperbarui.");
      window.setTimeout(() => setToast(""), 3000);
    },
    onError: (err) => setToast("Gagal memperbarui barang: " + err.message),
  });
  const deleteInventoryMutation = trpc.attendance.deleteInventory.useMutation({
    onSuccess: () => {
      inventoryQuery.refetch();
      setToast("Barang inventaris berhasil dihapus.");
      window.setTimeout(() => setToast(""), 3000);
    },
    onError: (err) => setToast("Gagal menghapus barang: " + err.message),
  });
  const addAdminMutation = trpc.attendance.addAdminEmail.useMutation({
    onSuccess: () => {
      adminsQuery.refetch();
      setToast("Email admin berhasil ditambahkan.");
      window.setTimeout(() => setToast(""), 3000);
    },
    onError: (err) => {
      setToast("Gagal menambah admin: " + err.message);
      window.setTimeout(() => setToast(""), 4000);
    }
  });
  const removeAdminMutation = trpc.attendance.removeAdminEmail.useMutation({
    onSuccess: () => {
      adminsQuery.refetch();
      setToast("Akses admin berhasil dicabut.");
      window.setTimeout(() => setToast(""), 3000);
    },
    onError: (err) => {
      setToast("Gagal mencabut akses: " + err.message);
      window.setTimeout(() => setToast(""), 4000);
    }
  });
  const liveStaff = useMemo(() => (analyticsQuery.data?.staffList ?? []).map((staff) => ({
    name: staff.name,
    role: "Staff",
    initials: staff.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
    attendance: `${staff.attendanceRate}%`,
    attendanceRate: staff.attendanceRate,
    presentDays: staff.presentDays,
    late: 0,
    incomplete: Math.max(0, staff.totalDays - staff.presentDays),
    trend: staff.attendanceRate >= 85 ? "up" : "down",
    tone: staff.attendanceRate < 80 ? "rose" : staff.attendanceRate < 85 ? "amber" : "emerald",
  })), [analyticsQuery.data?.staffList]);
  const activeStaff = isLiveAdmin ? liveStaff : staffPerformance;
  const liveRequests = useMemo(() => (leaveQuery.data ?? []).map((request) => ({
    id: request.id,
    name: request.personName,
    initials: request.personName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
    type: "Pengajuan cuti",
    period: `${request.startDate}–${request.endDate}`,
    days: `${Math.max(1, Math.floor((Date.parse(request.endDate) - Date.parse(request.startDate)) / 86400000) + 1)} hari`,
    submitted: new Date(request.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
    reason: request.reason,
    backendStatus: request.status,
  })), [leaveQuery.data]);
  const activeRequests = isLiveAdmin ? liveRequests : leaveRequests;
  
  const demoItemRequests = [
    { id: 101, name: "Dimas Pratama", initials: "DP", itemName: "Kertas A4 80gsm (5 Rim)", branch: "Puri", room: "Ruang Admin", quantity: 5, price: "Rp 275.000", submitted: "14 Agu 2026", description: "Keperluan cetak laporan bulanan", backendStatus: "pending" },
    { id: 102, name: "Alya Rahmawati", initials: "AR", itemName: "Toner Printer HP LaserJet", branch: "HOB LOT", room: "Ruang Kasir", quantity: 1, price: "Rp 850.000", submitted: "13 Agu 2026", description: "Toner habis untuk cetak nota pelanggan", backendStatus: "pending" },
  ];

  const liveItemRequests = useMemo(() => (itemRequestsQuery.data ?? []).map((req) => ({
    id: req.id,
    name: req.personName,
    initials: req.personName.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase(),
    itemName: req.itemName,
    branch: req.branch,
    room: req.room,
    quantity: req.quantity,
    price: req.price,
    submitted: new Date(req.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
    description: req.description || "-",
    backendStatus: req.status,
  })), [itemRequestsQuery.data]);

  const activeItemRequests = isLiveAdmin ? liveItemRequests : demoItemRequests;
  const pendingCount = isLiveAdmin ? liveRequests.filter((request) => request.backendStatus === "pending").length : 3;
  const filteredStaff = useMemo(() => activeStaff.filter((staff) => `${staff.name} ${staff.role}`.toLowerCase().includes(query.toLowerCase())), [activeStaff, query]);
  const liveAverage = liveStaff.length ? Math.round(liveStaff.reduce((sum, staff) => sum + staff.attendanceRate, 0) / liveStaff.length) : 0;
  const displayTrend = isLiveAdmin ? [{ label: "Periode", value: liveAverage, present: `${liveStaff.reduce((sum, staff) => sum + staff.presentDays, 0)} hari hadir` }] : attendanceTrend;
  const attendanceRowsForView = isLiveAdmin ? liveStaff.map((staff) => ({ date: analyticsQuery.data?.attendanceOverview.dateRangeStart && analyticsQuery.data?.attendanceOverview.dateRangeEnd ? `${analyticsQuery.data.attendanceOverview.dateRangeStart}–${analyticsQuery.data.attendanceOverview.dateRangeEnd}` : period, staff: staff.name, id: "Person ID terpetakan", in: `${staff.presentDays} hari hadir`, out: `${staff.presentDays + staff.incomplete} hari terukur`, status: staff.attendanceRate >= 85 ? "Hadir" : "Perlu perhatian" })) : attendanceRows;
  const displayedPeriod = isLiveAdmin && analyticsQuery.data?.attendanceOverview.dateRangeStart && analyticsQuery.data?.attendanceOverview.dateRangeEnd ? `${analyticsQuery.data.attendanceOverview.dateRangeStart}–${analyticsQuery.data.attendanceOverview.dateRangeEnd}` : period;

  const updateRequest = (id: number, status: "Disetujui" | "Ditolak") => {
    if (isLiveAdmin) {
      updateLeaveMutation.mutate({ requestId: id, status: status === "Disetujui" ? "approved" : "rejected" });
      return;
    }
    setRequestStates((current) => ({ ...current, [id]: status }));
    setToast(status === "Disetujui" ? "Pengajuan cuti disetujui dalam mode demo." : "Pengajuan cuti ditolak dalam mode demo.");
    window.setTimeout(() => setToast(""), 3000);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f8f4eb] text-slate-900">
      <SacredGeometryBackground />
      <PreviewRibbon isLive={isLiveAdmin} accessDenied={accessDenied} />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1560px] pt-10">
        <aside className={`fixed inset-y-10 left-0 z-40 w-72 border-r border-amber-100 bg-[#fffdf8]/95 px-5 py-6 shadow-xl backdrop-blur-md transition-transform lg:sticky lg:top-10 lg:flex lg:h-[calc(100vh-2.5rem)] lg:translate-x-0 lg:flex-col lg:shadow-none ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="mb-10 flex items-center gap-3 px-3"><SacredMark /><div><p className="text-[10px] uppercase tracking-[0.2em] text-amber-700">Precision Portal</p><p className="font-semibold text-slate-900">Admin / HR</p></div></div>
          <div className="mb-8 rounded-2xl bg-[#17233d] p-4 text-white"><div className="flex items-center gap-3"><Avatar className="h-11 w-11 border border-amber-200/70 bg-amber-100"><AvatarFallback className="bg-amber-100 text-sm font-semibold text-[#17233d]">HR</AvatarFallback></Avatar><div><p className="text-sm font-semibold">Nadia Hartono</p><p className="text-xs text-slate-300">HR Administrator</p></div></div><div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-300"><span>Access level</span><span className="font-medium text-amber-200">Full access</span></div></div>
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Workspace</p>
          <nav className="space-y-1">
            {navItems.map(({ label, icon: Icon, count }) => <button key={label} type="button" onClick={() => { setActiveNav(label); setMobileMenuOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${activeNav === label ? "bg-amber-50 font-semibold text-amber-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}><Icon className={`h-4 w-4 ${activeNav === label ? "text-amber-700" : "text-slate-400"}`} />{label}{count && <span className="ml-auto rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white">{count}</span>}</button>)}
          </nav>
          <div className="mt-auto rounded-2xl border border-amber-100 bg-amber-50/60 p-4"><div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800"><ShieldCheck className="h-4 w-4 text-amber-700" />Data terkelola aman</div><p className="text-xs leading-5 text-slate-500">Perubahan persetujuan dan saldo cuti tercatat untuk audit HR.</p></div>
          <button type="button" onClick={() => { void logout(); }} className="mt-5 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"><LogOut className="h-4 w-4" />Keluar dari portal</button>
        </aside>
        {mobileMenuOpen && <button type="button" aria-label="Tutup menu" onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 z-30 bg-slate-900/20 lg:hidden" />}

        <main className="min-w-0 flex-1 px-4 pb-10 sm:px-8 lg:px-10">
          <header className="flex items-center justify-between border-b border-amber-100/80 py-5 lg:py-7"><div className="flex items-center gap-3"><Button type="button" variant="outline" size="icon" onClick={() => setMobileMenuOpen(true)} className="border-amber-200 bg-white/70 lg:hidden"><Menu className="h-4 w-4" /></Button><div><p className="text-xs font-medium uppercase tracking-[0.18em] text-amber-700">{displayedPeriod}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Pusat kendali kehadiran</h1></div></div><div className="flex items-center gap-3"><div className="hidden items-center gap-2 rounded-xl border border-amber-100 bg-white/70 px-3 py-2 text-xs text-slate-500 sm:flex"><Activity className={`h-3.5 w-3.5 ${isLiveAdmin ? "text-emerald-600" : "text-slate-400"}`} />{isLiveAdmin ? "Data live dari CSV terbaru" : "Data contoh untuk pratinjau"}</div><Button type="button" variant="outline" size="icon" className="border-amber-200 bg-white/70"><MoreHorizontal className="h-4 w-4" /></Button><Avatar className="h-10 w-10 border border-amber-200 bg-amber-50"><AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">NH</AvatarFallback></Avatar></div></header>

          {(authLoading || accessDenied || (isLiveAdmin && (analyticsQuery.isError || leaveQuery.isError))) && <div className={`rounded-2xl border px-4 py-3 text-sm ${authLoading ? "border-slate-200 bg-white/80 text-slate-600" : accessDenied || analyticsQuery.isError || leaveQuery.isError ? "border-rose-200 bg-rose-50 text-rose-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>{authLoading ? "Memeriksa akses admin…" : accessDenied ? "Akun ini dapat melihat mockup, tetapi tidak memiliki akses Portal Admin produksi." : `Data admin belum dapat dimuat: ${analyticsQuery.error?.message ?? leaveQuery.error?.message ?? "periksa konfigurasi dataset terbaru."}`}</div>}

          <section className="flex flex-col gap-4 py-7 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-sm font-medium text-amber-700">Ringkasan operasional</p><h2 className="text-2xl font-semibold tracking-tight text-slate-950">Selamat pagi, Nadia</h2><p className="mt-2 text-sm text-slate-500">Pantau kehadiran, cuti, dan tindak lanjut tim dalam satu layar.</p></div><div className="flex items-center gap-2"><div className="relative"><CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700" /><select value={period} onChange={(event) => setPeriod(event.target.value)} className="h-10 appearance-none rounded-xl border border-amber-200 bg-white py-2 pl-9 pr-9 text-sm text-slate-700 shadow-sm outline-none focus:border-amber-400"><option>11–15 Agustus 2026</option><option>01–15 Agustus 2026</option><option>01–31 Juli 2026</option></select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /></div><Button type="button" className="h-10 bg-[#17233d] text-white hover:bg-[#223252]"><FileBarChart className="mr-2 h-4 w-4" />Export laporan</Button></div></section>

          {activeNav === "Overview" && <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><MetricCard icon={UsersRound} label="Total staff aktif" value={isLiveAdmin ? String(analyticsQuery.data?.attendanceOverview.totalEmployees ?? 0) : "30"} detail={isLiveAdmin ? "Dari data absensi terbaru" : "Dari 32 akun terdaftar"} trend={isLiveAdmin ? undefined : "+2 bulan ini"} tone="gold" /><MetricCard icon={CheckCircle2} label="Hadir hari ini" value={isLiveAdmin ? String(liveStaff.reduce((total, staff) => total + staff.presentDays, 0)) : "27"} detail={isLiveAdmin ? "Berdasarkan CSV terbaru" : "90% dari total staff"} trend={isLiveAdmin ? undefined : "+4,2% vs kemarin"} tone="green" /><MetricCard icon={Clock3} label="Perlu perhatian" value={isLiveAdmin ? String(liveStaff.filter((staff) => staff.attendanceRate < 85).length) : "5"} detail="Terlambat atau belum checkout" trend={isLiveAdmin ? undefined : "-2 dari kemarin"} tone="blue" /><MetricCard icon={WalletCards} label="Menunggu persetujuan" value={String(pendingCount)} detail="Pengajuan cuti aktif" tone="purple" /></section>
            <section className="mt-5 grid gap-5 xl:grid-cols-[1.45fr_0.85fr]"><Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="flex flex-row items-start justify-between space-y-0 border-b border-slate-100 pb-4"><div><CardTitle className="text-base">Tren kehadiran minggu ini</CardTitle><p className="mt-1 text-xs text-slate-500">Persentase staff yang hadir per hari</p></div><Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50">{isLiveAdmin ? `Rata-rata ${liveAverage}%` : "Rata-rata 89%"}</Badge></CardHeader><CardContent className="p-5"><div className="flex h-64 items-end gap-3 border-b border-l border-slate-200 px-3 pb-0 pt-6 sm:gap-6">{displayTrend.map((item) => <div key={item.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><span className="text-[10px] font-medium text-slate-400">{item.value}%</span><div className="w-full max-w-12 rounded-t-xl bg-gradient-to-t from-amber-600 to-amber-300 shadow-[0_8px_15px_rgba(217,119,6,0.18)]" style={{ height: `${item.value * 0.72}%` }} /><span className="text-[10px] text-slate-500">{item.label}</span><span className="hidden text-[10px] text-slate-400 sm:inline">{item.present}</span></div>)}</div><div className="mt-4 flex items-center justify-between text-xs text-slate-500"><span>Periode: {displayedPeriod}</span><span className="flex items-center gap-1 font-medium text-emerald-700"><ArrowUpRight className="h-3.5 w-3.5" />+3,8% dari minggu lalu</span></div></CardContent></Card><Card className="border-[#17233d] bg-[#17233d] text-white shadow-[0_14px_35px_rgba(23,35,61,0.18)]"><CardHeader className="border-b border-white/10 pb-4"><CardTitle className="text-base text-white">Tindak lanjut hari ini</CardTitle><p className="mt-1 text-xs text-slate-300">Prioritas yang membutuhkan perhatian Admin.</p></CardHeader><CardContent className="space-y-3 p-5"><div className="rounded-xl border border-white/10 bg-white/5 p-4"><div className="flex items-center justify-between"><span className="text-sm font-medium">Belum checkout</span><span className="text-xl font-semibold text-amber-200">2</span></div><p className="mt-1 text-xs text-slate-300">Rafi Nugraha dan Sinta Maharani</p></div><div className="rounded-xl border border-white/10 bg-white/5 p-4"><div className="flex items-center justify-between"><span className="text-sm font-medium">Pengajuan cuti</span><span className="text-xl font-semibold text-amber-200">{pendingCount}</span></div><p className="mt-1 text-xs text-slate-300">Menunggu pemeriksaan HR</p></div><div className="rounded-xl border border-white/10 bg-white/5 p-4"><div className="flex items-center justify-between"><span className="text-sm font-medium">Kehadiran rendah</span><span className="text-xl font-semibold text-amber-200">2</span></div><p className="mt-1 text-xs text-slate-300">Di bawah ambang 85% bulan ini</p></div><button type="button" onClick={() => setActiveNav("Performa")} className="flex w-full items-center justify-between pt-2 text-sm font-medium text-amber-200 hover:text-white">Buka analitik performa <ChevronRight className="h-4 w-4" /></button></CardContent></Card></section>
            <section className="mt-5 grid gap-5 xl:grid-cols-[1.25fr_1fr]"><Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-slate-100 pb-4"><div><CardTitle className="text-base">Staff yang perlu ditinjau</CardTitle><p className="mt-1 text-xs text-slate-500">Berdasarkan kehadiran periode aktif.</p></div><Button type="button" variant="ghost" onClick={() => setActiveNav("Performa")} className="text-xs text-amber-700 hover:bg-amber-50 hover:text-amber-800">Lihat semua <ChevronRight className="ml-1 h-3.5 w-3.5" /></Button></CardHeader><CardContent className="p-0"><div className="divide-y divide-slate-100">{activeStaff.slice(2).map((staff) => <div key={staff.name} className="flex items-center justify-between gap-4 px-5 py-4"><div className="flex min-w-0 items-center gap-3"><Avatar className="h-9 w-9 border border-amber-100 bg-amber-50"><AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">{staff.initials}</AvatarFallback></Avatar><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-800">{staff.name}</p><p className="text-xs text-slate-500">{staff.role} · {staff.late} kali terlambat</p></div></div><div className="text-right"><p className="text-sm font-semibold text-rose-700">{staff.attendance}</p><p className="text-[10px] text-slate-400">kehadiran</p></div></div>)}</div></CardContent></Card><Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-slate-100 pb-4"><div><CardTitle className="text-base">Pengajuan cuti terbaru</CardTitle><p className="mt-1 text-xs text-slate-500">Perlu keputusan Admin.</p></div><Badge className="border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50">{pendingCount} pending</Badge></CardHeader><CardContent className="space-y-3 p-5">{activeRequests.slice(0, 2).map((request) => <div key={request.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"><div className="flex min-w-0 items-center gap-3"><Avatar className="h-9 w-9 border border-amber-100 bg-amber-50"><AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">{request.initials}</AvatarFallback></Avatar><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-800">{request.name}</p><p className="text-xs text-slate-500">{request.type} · {request.days}</p></div></div><Button type="button" size="sm" variant="outline" onClick={() => setActiveNav("Persetujuan Cuti")} className="shrink-0 border-amber-200 text-xs text-amber-800 hover:bg-amber-50">Tinjau</Button></div>)}</CardContent></Card></section>
          </>}

          {activeNav === "Upload CSV Absensi" && (
            <section className="space-y-5">
              <AttendanceUploader />
            </section>
          )}

          {activeNav === "Manajemen Karyawan" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">Manajemen Karyawan & Hak Akses</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Kelola daftar staff, kode akses, divisi, jabatan, dan hak akses khusus persetujuan ruangan.</p>
                  </div>
                  <Button type="button" onClick={() => setShowAddStaffModal(true)} className="bg-[#17233d] text-white hover:bg-[#223252]">
                    <UsersRound className="mr-2 h-4 w-4" /> Tambah Karyawan
                  </Button>
                </CardHeader>
                <CardContent className="overflow-x-auto p-0">
                  <table className="w-full min-w-[880px] text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400">
                      <tr>
                        <th className="px-5 py-4 font-medium">Nama</th>
                        <th className="px-5 py-4 font-medium">Divisi</th>
                        <th className="px-5 py-4 font-medium">Jabatan</th>
                        <th className="px-5 py-4 font-medium">Kode Akses</th>
                        <th className="px-5 py-4 font-medium">Hak Akses Ruangan</th>
                        <th className="px-5 py-4 font-medium">Status</th>
                        <th className="px-5 py-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {demoStaffList.map((st) => (
                        <tr key={st.id} className="hover:bg-amber-50/30">
                          <td className="px-5 py-4 font-medium text-slate-900">{st.name}</td>
                          <td className="px-5 py-4 text-slate-600">{st.divisi}</td>
                          <td className="px-5 py-4 text-slate-600">{st.jabatan}</td>
                          <td className="px-5 py-4 font-mono text-xs text-amber-800">{st.accessCode}</td>
                          <td className="px-5 py-4">
                            {st.canManageRoomBooking ? (
                              <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">Boleh kelola</Badge>
                            ) : (
                              <span className="text-xs text-slate-400">Standar</span>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <Badge className={st.status === "Aktif" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}>
                              {st.status}
                            </Badge>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button type="button" size="sm" variant="outline" onClick={() => { setEditingStaff(st); setShowEditModal(true); }} className="border-amber-200 text-xs text-amber-800 hover:bg-amber-50">
                                Edit
                              </Button>
                              <Button type="button" size="sm" variant="outline" onClick={() => {
                                setDemoStaffList(demoStaffList.map(item => item.id === st.id ? { ...item, status: item.status === "Aktif" ? "Terminate" : "Aktif" } : item));
                                setToast(`Status ${st.name} diubah.`);
                                window.setTimeout(() => setToast(""), 3000);
                              }} className={st.status === "Aktif" ? "border-rose-200 text-xs text-rose-700 hover:bg-rose-50" : "border-emerald-200 text-xs text-emerald-700 hover:bg-emerald-50"}>
                                {st.status === "Aktif" ? "Terminate" : "Aktifkan"}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </section>
          )}

          {activeNav === "Absensi Staff" && <section className="space-y-5"><Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="text-base">Absensi seluruh staff</CardTitle><p className="mt-1 text-xs text-slate-500">Periode aktif: {period}. Data berasal dari CSV terakhir yang diunggah.</p></div><div className="relative w-full sm:w-64"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama staff" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-amber-400" /></div></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[760px] text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400"><tr><th className="px-5 py-4 font-medium">Tanggal</th><th className="px-5 py-4 font-medium">Staff</th><th className="px-5 py-4 font-medium">Check-in</th><th className="px-5 py-4 font-medium">Check-out</th><th className="px-5 py-4 font-medium">Status</th><th className="px-5 py-4 font-medium">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{attendanceRowsForView.filter((row) => `${row.staff} ${row.id}`.toLowerCase().includes(query.toLowerCase())).map((row) => <tr key={`${row.date}-${row.id}`} className="hover:bg-amber-50/30"><td className="px-5 py-4 text-slate-600">{row.date}</td><td className="px-5 py-4"><p className="font-medium text-slate-800">{row.staff}</p><p className="text-xs text-slate-400">{row.id}</p></td><td className="px-5 py-4 text-slate-600">{row.in}</td><td className="px-5 py-4 text-slate-600">{row.out}</td><td className="px-5 py-4"><StatusBadge status={row.status} /></td><td className="px-5 py-4"><Button type="button" size="sm" variant="ghost" className="text-xs text-amber-700 hover:bg-amber-50">Detail</Button></td></tr>)}</tbody></table></CardContent></Card></section>}

          {activeNav === "Performa" && <section className="space-y-5"><Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="flex flex-col gap-1 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="text-base">Analitik performa kehadiran</CardTitle><p className="mt-1 text-xs text-slate-500">Gunakan metrik ini sebagai sinyal tindak lanjut, bukan penilaian tunggal.</p></div><Badge className="w-fit border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-50">Ambang perhatian &lt; 85%</Badge></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[720px] text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400"><tr><th className="px-5 py-4 font-medium">Staff</th><th className="px-5 py-4 font-medium">Kehadiran</th><th className="px-5 py-4 font-medium">Terlambat</th><th className="px-5 py-4 font-medium">Tidak lengkap</th><th className="px-5 py-4 font-medium">Tren</th><th className="px-5 py-4 font-medium">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredStaff.map((staff) => <tr key={staff.name} className="hover:bg-amber-50/30"><td className="px-5 py-4"><div className="flex items-center gap-3"><Avatar className="h-9 w-9 border border-amber-100 bg-amber-50"><AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">{staff.initials}</AvatarFallback></Avatar><div><p className="font-medium text-slate-800">{staff.name}</p><p className="text-xs text-slate-400">{staff.role}</p></div></div></td><td className="px-5 py-4"><div className="flex items-center gap-3"><span className={`font-semibold ${staff.tone === "rose" ? "text-rose-700" : staff.tone === "amber" ? "text-amber-700" : "text-emerald-700"}`}>{staff.attendance}</span><div className="h-1.5 w-20 rounded-full bg-slate-100"><div className={`h-full rounded-full ${staff.tone === "rose" ? "bg-rose-400" : staff.tone === "amber" ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: staff.attendance }} /></div></div></td><td className="px-5 py-4 text-slate-600">{staff.late} kali</td><td className="px-5 py-4 text-slate-600">{staff.incomplete} hari</td><td className="px-5 py-4">{staff.trend === "up" ? <ArrowUpRight className="h-4 w-4 text-emerald-600" /> : <ArrowDownRight className="h-4 w-4 text-rose-600" />}</td><td className="px-5 py-4"><Badge className={staff.tone === "rose" ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50" : staff.tone === "amber" ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50" : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50"}>{staff.tone === "rose" ? "Perlu tindak lanjut" : staff.tone === "amber" ? "Pantau" : "Stabil"}</Badge></td></tr>)}</tbody></table></CardContent></Card></section>}

          {activeNav === "Persetujuan Cuti" && <section className="space-y-5"><div className="grid gap-4 sm:grid-cols-3"><MetricCard icon={FileText} label="Menunggu keputusan" value={String(pendingCount)} detail="Pengajuan aktif" tone="purple" /><MetricCard icon={CheckCircle2} label="Disetujui bulan ini" value={isLiveAdmin ? "—" : "14"} detail={isLiveAdmin ? "Belum dihitung dari periode aktif" : "Dari 18 pengajuan"} trend={isLiveAdmin ? undefined : "+16% bulan lalu"} tone="green" /><MetricCard icon={WalletCards} label="Sisa kuota tim" value={isLiveAdmin ? "—" : "78 hari"} detail={isLiveAdmin ? "Tersedia setelah profil dimuat" : "Akumulasi staff aktif"} tone="gold" /></div><Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Antrian pengajuan cuti</CardTitle><p className="mt-1 text-xs text-slate-500">Periksa periode, alasan, dan saldo sebelum mengambil keputusan.</p></CardHeader><CardContent className="divide-y divide-slate-100 p-0">{activeRequests.map((request) => { const status = requestStates[request.id] ?? ("backendStatus" in request ? (request.backendStatus === "approved" ? "Disetujui" : request.backendStatus === "rejected" ? "Ditolak" : "Menunggu") : "Menunggu"); return <div key={request.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"><div className="flex min-w-0 items-start gap-3"><Avatar className="h-10 w-10 border border-amber-100 bg-amber-50"><AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">{request.initials}</AvatarFallback></Avatar><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="font-medium text-slate-800">{request.name}</p><Badge className="border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-50">{request.type}</Badge></div><p className="mt-1 text-sm text-slate-600">{request.period} <span className="text-slate-400">· {request.days}</span></p><p className="mt-1 text-xs text-slate-400">Diajukan {request.submitted} · {request.reason}</p></div></div><div className="flex items-center gap-2 lg:shrink-0"><Badge className={status === "Menunggu" ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50" : status === "Disetujui" ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50" : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50"}>{status}</Badge>{status === "Menunggu" && <><Button type="button" size="sm" onClick={() => updateRequest(request.id, "Disetujui")} className="bg-emerald-700 text-white hover:bg-emerald-800"><Check className="mr-1.5 h-3.5 w-3.5" />Setujui</Button><Button type="button" size="sm" variant="outline" onClick={() => updateRequest(request.id, "Ditolak")} className="border-rose-200 text-rose-700 hover:bg-rose-50"><X className="mr-1.5 h-3.5 w-3.5" />Tolak</Button></>}</div></div>; })}</CardContent></Card></section>}

          {activeNav === "Persetujuan Barang" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-base">Persetujuan Pengajuan Barang (Pengajuan Barang)</CardTitle>
                  <p className="mt-1 text-xs text-slate-500">Tinjau dan setujui atau tolak permintaan barang operasional cabang dan ruangan.</p>
                </CardHeader>
                <CardContent className="divide-y divide-slate-100 p-0">
                  {activeItemRequests.map((req) => {
                    const statusKey = req.id + 10000;
                    const status = requestStates[statusKey] ?? ("backendStatus" in req ? (req.backendStatus === "approved" ? "Disetujui" : req.backendStatus === "rejected" ? "Ditolak" : "Menunggu") : "Menunggu");
                    return (
                      <div key={req.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex min-w-0 items-start gap-3">
                          <Avatar className="h-10 w-10 border border-amber-100 bg-amber-50">
                            <AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">{req.initials}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-medium text-slate-800">{req.itemName}</p>
                              <Badge className="border-amber-200 bg-amber-50 text-amber-800">{req.branch}</Badge>
                              <Badge variant="outline" className="text-slate-600">{req.room}</Badge>
                            </div>
                            <p className="mt-1 text-sm font-semibold text-slate-900">
                              Qty: {req.quantity} unit · Est. Harga: {req.price}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              Pemohon: <span className="font-medium text-slate-700">{req.name}</span> ({req.submitted}) · Catatan: {req.description}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 lg:shrink-0">
                          <Badge className={status === "Menunggu" ? "border-amber-200 bg-amber-50 text-amber-700" : status === "Disetujui" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}>
                            {status}
                          </Badge>
                          {status === "Menunggu" && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                  if (isLiveAdmin) {
                                    updateItemMutation.mutate({ requestId: req.id, status: "approved" });
                                  } else {
                                    setRequestStates((c) => ({ ...c, [statusKey]: "Disetujui" }));
                                    setToast("Pengajuan barang disetujui dalam mode demo.");
                                    window.setTimeout(() => setToast(""), 3000);
                                  }
                                }}
                                className="bg-emerald-700 text-white hover:bg-emerald-800"
                              >
                                <Check className="mr-1.5 h-3.5 w-3.5" /> Setujui
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  if (isLiveAdmin) {
                                    updateItemMutation.mutate({ requestId: req.id, status: "rejected" });
                                  } else {
                                    setRequestStates((c) => ({ ...c, [statusKey]: "Ditolak" }));
                                    setToast("Pengajuan barang ditolak dalam mode demo.");
                                    window.setTimeout(() => setToast(""), 3000);
                                  }
                                }}
                                className="border-rose-200 text-rose-700 hover:bg-rose-50"
                              >
                                <X className="mr-1.5 h-3.5 w-3.5" /> Tolak
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {!activeItemRequests.length && (
                    <div className="p-8 text-center text-sm text-slate-500">Belum ada pengajuan barang dari staff.</div>
                  )}
                </CardContent>
              </Card>
            </section>
          )}

          {activeNav === "Inventaris" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">Manajemen Inventaris & Aset Gereja</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Kelola barang, nomor seri, kode inventaris otomatis (1 tahun sekali), dan filter berdasarkan cabang serta ruangan.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <select value={invBranchFilter} onChange={(e) => setInvBranchFilter(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400">
                      <option value="Semua">Semua Cabang</option>
                      <option value="Puri">Puri</option>
                      <option value="HOB">HOB</option>
                      <option value="LOT">LOT</option>
                    </select>
                    <input type="text" placeholder="Cari ruangan..." value={invRoomFilter} onChange={(e) => setInvRoomFilter(e.target.value)} className="h-10 w-36 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
                    <input type="text" placeholder="Cari Nama / Serial..." value={invSearchQuery} onChange={(e) => setInvSearchQuery(e.target.value)} className="h-10 w-44 rounded-xl border border-amber-300 bg-amber-50/30 px-3 text-sm outline-none focus:border-amber-500" />
                    <Button type="button" onClick={() => {
                      // Export Excel simulation / implementation
                      const rows = (isLiveAdmin ? (inventoryQuery.data ?? []) : demoInventory).filter(item => {
                        if (invBranchFilter !== "Semua" && item.branch !== invBranchFilter) return false;
                        if (invRoomFilter && !item.room.toLowerCase().includes(invRoomFilter.toLowerCase())) return false;
                        return true;
                      });
                      let csv = "Kode Inventaris,Nama Barang,Cabang,Ruangan,Serial Number,Keterangan\n";
                      rows.forEach(r => {
                        csv += `"${r.inventoryCode}","${r.itemName}","${r.branch}","${r.room}","${r.serialNumber || ""}","${r.description || ""}"\n`;
                      });
                      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `Laporan_Inventaris_${invBranchFilter}_${new Date().getFullYear()}.csv`;
                      a.click();
                      setToast("Export inventaris berhasil diunduh.");
                      window.setTimeout(() => setToast(""), 3000);
                    }} variant="outline" className="h-10 border-amber-200 text-amber-800 hover:bg-amber-50">
                      Export Excel / CSV
                    </Button>
                    <Button type="button" onClick={() => {
                      window.print();
                    }} variant="outline" className="h-10 border-amber-200 text-amber-800 hover:bg-amber-50">
                      Export PDF
                    </Button>
                    <Button type="button" onClick={() => setShowAddInvModal(true)} className="h-10 bg-[#17233d] text-white hover:bg-[#223252]">
                      <Package className="mr-2 h-4 w-4" /> Tambah Barang
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="overflow-x-auto p-0">
                  <table className="w-full min-w-[900px] text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400">
                      <tr>
                        <th className="px-5 py-4 font-medium">Kode Inventaris</th>
                        <th className="px-5 py-4 font-medium">Nama Barang</th>
                        <th className="px-5 py-4 font-medium">Cabang</th>
                        <th className="px-5 py-4 font-medium">Ruangan</th>
                        <th className="px-5 py-4 font-medium">Serial / Keterangan</th>
                        <th className="px-5 py-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(isLiveAdmin ? (inventoryQuery.data ?? []) : demoInventory.filter(item => {
                        if (invBranchFilter !== "Semua" && item.branch !== invBranchFilter) return false;
                        if (invRoomFilter && !item.room.toLowerCase().includes(invRoomFilter.toLowerCase())) return false;
                        return true;
                      })).map((item) => (
                        <tr key={item.id} className="hover:bg-amber-50/30">
                          <td className="px-5 py-4 font-mono text-xs font-semibold text-amber-800">{item.inventoryCode}</td>
                          <td className="px-5 py-4 font-medium text-slate-900">
                            <div className="flex items-center gap-2">
                              {item.photoUrl && <img src={item.photoUrl} alt="" className="h-8 w-8 rounded-lg object-cover" />}
                              <span>{item.itemName}</span>
                            </div>
                          </td>
                          <td className="px-5 py-4"><Badge className="border-amber-200 bg-amber-50 text-amber-800">{item.branch}</Badge></td>
                          <td className="px-5 py-4 text-slate-700">{item.room}</td>
                          <td className="px-5 py-4 text-xs text-slate-500">{item.serialNumber ? `S/N: ${item.serialNumber} · ` : ""}{item.description || "—"}</td>
                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button type="button" size="sm" variant="outline" onClick={() => setEditingInv(item)} className="border-amber-200 text-xs text-amber-800 hover:bg-amber-50">Edit</Button>
                              <Button type="button" size="sm" variant="outline" onClick={() => {
                                if (isLiveAdmin) deleteInventoryMutation.mutate({ id: item.id });
                                else {
                                  setDemoInventory(demoInventory.filter(i => i.id !== item.id));
                                  setToast("Barang dihapus (mode demo).");
                                  window.setTimeout(() => setToast(""), 3000);
                                }
                              }} className="border-rose-200 text-xs text-rose-700 hover:bg-rose-50">Hapus</Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </section>
          )}

          {activeNav === "Review Tugas & KPI" && (
            <section className="space-y-6">
              <Card className="border-amber-100/95 bg-white/95 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="border-b border-slate-100 pb-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="text-lg">Review Tugas Staff & Penilaian KPI</CardTitle>
                      <p className="mt-1 text-xs text-slate-500">Periksa tugas yang berstatus 'Submit Done', berikan checklist komunikasi & kreativitas, tandai penundaan pihak lain, dan selesaikan tugas.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Total Poin Maksimal: 5</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    {[
                      { id: 101, staffName: "Rafi Nugraha", title: "Penyusunan Jadwal Ibadah Raya Minggu", category: "Media & Kreatif", subcategory: "Desain Visual", status: "Submit Done", deadline: "2026-08-15", hasComm: true, hasCreat: true, delayed: false, score: 5, grade: "A" },
                      { id: 102, staffName: "Alya Rahmawati", title: "Rekonsiliasi Keuangan Bulanan Cabang Puri", category: "Administrasi", subcategory: "Laporan Keuangan", status: "Dalam Proses", deadline: "2026-08-18", hasComm: false, hasCreat: false, delayed: false, score: 3, grade: "C" },
                      { id: 103, staffName: "Nadia Putri", title: "Maintenance Sound System Utama", category: "Operasional", subcategory: "Teknis Audio", status: "Selesai", deadline: "2026-08-12", hasComm: true, hasCreat: true, delayed: false, score: 5, grade: "A" },
                    ].map((task) => (
                      <div key={task.id} className="rounded-2xl border border-amber-200/75 bg-[#fffdf8] p-5 shadow-sm space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{task.staffName}</span>
                              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${task.status === "Submit Done" ? "bg-amber-500 text-white" : task.status === "Selesai" ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"}`}>{task.status}</span>
                            </div>
                            <h3 className="mt-2 text-base font-semibold text-slate-900">{task.title}</h3>
                            <p className="text-xs text-slate-500">{task.category} &gt; {task.subcategory} · Deadline: {task.deadline}</p>
                          </div>
                          <div className="text-right">
                            <span className="text-2xl font-bold text-amber-700">Grade {task.grade}</span>
                            <p className="text-[10px] text-slate-400">Poin: {task.score}/5</p>
                          </div>
                        </div>

                        <div className="rounded-xl border border-amber-100 bg-white p-4 space-y-3">
                          <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Form Review Atasan & KPI</p>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <label className="flex items-center gap-2 cursor-pointer bg-slate-50 p-2 rounded-lg border border-slate-200">
                              <input type="checkbox" defaultChecked={task.hasComm} className="rounded text-amber-600" />
                              <span>Komunikasi Bidang Terkait</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer bg-slate-50 p-2 rounded-lg border border-slate-200">
                              <input type="checkbox" defaultChecked={task.hasCreat} className="rounded text-amber-600" />
                              <span>Kreativitas & Inovasi</span>
                            </label>
                          </div>
                          <div className="flex items-center justify-between pt-2">
                            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                              <input type="checkbox" defaultChecked={task.delayed} className="rounded text-amber-600" />
                              <span>Pekerjaan Ditunda (Pihak Lain)</span>
                            </label>
                            <Button size="sm" onClick={() => {
                              setToast(`Review tugas ${task.title} berhasil disimpan & dinilai.`);
                              window.setTimeout(() => setToast(""), 3000);
                            }} className="bg-[#17233d] text-white hover:bg-[#223252] text-xs h-9">
                              Selesaikan & Nilai KPI
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between text-[11px] text-slate-500">
                            <span>Bobot Ketepatan & Tepat Waktu</span>
                            <span className="font-semibold text-amber-800">88% (Sangat Baik)</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 rounded-full" style={{ width: '88%' }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

          {activeNav === "Kelola Admin" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">Kelola Admin / HR & Izin Akses</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Hanya email terdaftar di bawah yang diizinkan masuk sebagai Admin. Login Gmail biasa akan ditolak.</p>
                  </div>
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const input = form.elements.namedItem("adminEmail") as HTMLInputElement;
                    if (!input || !input.value) return;
                    const email = input.value.trim();
                    if (isLiveAdmin) {
                      addAdminMutation.mutate({ email });
                    } else {
                      setToast(`Email ${email} ditambahkan sebagai Admin (mode demo).`);
                      window.setTimeout(() => setToast(""), 3000);
                    }
                    form.reset();
                  }} className="flex items-center gap-2">
                    <input required name="adminEmail" type="email" placeholder="email@church.org" className="h-10 w-64 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
                    <Button type="submit" className="h-10 bg-[#17233d] text-white hover:bg-[#223252]">Tambah Admin</Button>
                  </form>
                </CardHeader>
                <CardContent className="overflow-x-auto p-0">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400">
                      <tr>
                        <th className="px-5 py-4 font-medium">Email Admin / HR</th>
                        <th className="px-5 py-4 font-medium">Hak Akses Menu yang Diizinkan</th>
                        <th className="px-5 py-4 font-medium">Ditambahkan Oleh</th>
                        <th className="px-5 py-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(isLiveAdmin ? (adminsQuery.data ?? []) : [
                        { id: 1, email: "nadia.hartono@puriintergen.org", addedBy: "Owner", createdAt: new Date(), permissions: '["*"]' },
                        { id: 2, email: "hr.support@puriintergen.org", addedBy: "Owner", createdAt: new Date(), permissions: '["Upload CSV Absensi", "Persetujuan Cuti"]' },
                      ]).map((admin) => {
                        const parsedPerms = (() => {
                          try {
                            return typeof admin.permissions === 'string' ? JSON.parse(admin.permissions) : (admin.permissions || ["*"]);
                          } catch {
                            return ["*"];
                          }
                        })();
                        return (
                          <tr key={admin.id} className="hover:bg-amber-50/30">
                            <td className="px-5 py-4 font-medium text-slate-900">
                              <div>{admin.email}</div>
                              <div className="text-xs text-slate-400">Dibuat: {new Date(admin.createdAt).toLocaleDateString("id-ID")}</div>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-wrap gap-1.5 max-w-xs">
                                {["Upload CSV Absensi", "Persetujuan Barang", "Persetujuan Cuti", "Performa Karyawan", "Riwayat Laporan", "Manajemen Karyawan", "Kelola Admin", "Inventaris"].map(menu => {
                                  const isChecked = parsedPerms.includes("*") || parsedPerms.includes(menu);
                                  return (
                                    <label key={menu} className="flex items-center gap-1 text-xs bg-slate-100 px-2 py-1 rounded-md text-slate-700 cursor-pointer hover:bg-amber-100">
                                      <input type="checkbox" checked={isChecked} onChange={(e) => {
                                        const checked = e.target.checked;
                                        let updated = [...parsedPerms];
                                        if (updated.includes("*")) updated = ["Upload CSV Absensi", "Persetujuan Barang", "Persetujuan Cuti", "Performa Karyawan", "Riwayat Laporan", "Manajemen Karyawan", "Kelola Admin", "Inventaris"];
                                        if (checked) {
                                          if (!updated.includes(menu)) updated.push(menu);
                                        } else {
                                          updated = updated.filter(m => m !== menu);
                                        }
                                        if (isLiveAdmin) {
                                          // Call mutation or save
                                          fetch("/api/trpc/updateAdminPermissions", {
                                            method: "POST",
                                            headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({ id: admin.id, permissions: updated })
                                          }).then(() => {
                                            setToast("Izin menu admin diperbarui.");
                                            window.setTimeout(() => setToast(""), 3000);
                                            adminsQuery.refetch();
                                          });
                                        } else {
                                          setToast(`Izin menu ${menu} diubah (demo).`);
                                          window.setTimeout(() => setToast(""), 3000);
                                        }
                                      }} className="rounded border-slate-300 text-amber-600" />
                                      <span>{menu}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </td>
                            <td className="px-5 py-4 text-slate-600">{admin.addedBy || "Owner"}</td>
                            <td className="px-5 py-4 text-right">
                              <Button type="button" size="sm" variant="outline" onClick={() => {
                                if (isLiveAdmin) {
                                  removeAdminMutation.mutate({ id: admin.id });
                                } else {
                                  setToast(`Admin ${admin.email} dihapus (mode demo).`);
                                  window.setTimeout(() => setToast(""), 3000);
                                }
                              }} className="border-rose-200 text-xs text-rose-700 hover:bg-rose-50">
                                Cabut Akses
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </section>
          )}

          <footer className="mt-8 flex flex-col gap-2 border-t border-amber-100/80 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between"><span>Portal Admin / HR · {isLiveAdmin ? "Mode produksi" : "Mode mockup"}</span><span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-amber-600" />Aksi persetujuan tercatat untuk audit</span></footer>
        </main>
      </div>
      {toast && <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#17233d] px-4 py-3 text-sm text-white shadow-xl"><CheckCircle2 className="h-4 w-4 text-emerald-300" />{toast}</div>}

      {showAddStaffModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-amber-200 bg-[#fffdf8] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-100 pb-4">
              <h2 className="text-xl font-semibold text-slate-900">Tambah Data Karyawan & Hak Akses</h2>
              <button type="button" onClick={() => setShowAddStaffModal(false)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const newSt = {
                id: demoStaffList.length + 1,
                name: String(fd.get("name") || "Staff Baru"),
                divisi: String(fd.get("divisi") || "General"),
                jabatan: String(fd.get("jabatan") || "Staff"),
                accessCode: `EMP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
                canManageRoomBooking: fd.get("canManageRoomBooking") === "on",
                status: "Aktif",
              };
              setDemoStaffList([newSt, ...demoStaffList]);
              setShowAddStaffModal(false);
              setToast(`Karyawan ${newSt.name} berhasil ditambahkan.`);
              window.setTimeout(() => setToast(""), 3000);
            }} className="mt-5 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Nama Karyawan</label>
                <input required name="name" placeholder="Nama lengkap" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Divisi</label>
                <input required name="divisi" placeholder="Contoh: Pastoral, Multimedia, Operation" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Jabatan</label>
                <input required name="jabatan" defaultValue="Staff" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <input type="checkbox" id="canManageRoomBooking" name="canManageRoomBooking" className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500" />
                <label htmlFor="canManageRoomBooking" className="text-sm font-medium text-slate-700">Boleh kelola Pemesanan Ruangan (setujui / tolak / edit jam)</label>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setShowAddStaffModal(false)}>Batal</Button>
                <Button type="submit" className="bg-[#17233d] text-white hover:bg-[#223252]">Simpan Karyawan</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddInvModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-amber-200 bg-[#fffdf8] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-100 pb-4">
              <h2 className="text-xl font-semibold text-slate-900">Tambah Barang Inventaris</h2>
              <button type="button" onClick={() => setShowAddInvModal(false)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const branch = String(fd.get("branch") || "Puri");
              const itemName = String(fd.get("itemName") || "");
              const serialNumber = String(fd.get("serialNumber") || "");
              const room = String(fd.get("room") || "");
              const description = String(fd.get("description") || "");
              const photoUrl = String(fd.get("photoUrl") || "");
              const year = new Date().getFullYear();
              const randNum = Math.floor(1000 + Math.random() * 9000);
              const codeBranch = branch === "Puri" ? "PURI" : branch === "HOB" ? "HOB" : "LOT";
              const inventoryCode = `INV-${codeBranch}-${year}-${String(randNum).padStart(4, "0")}`;

              if (isLiveAdmin) {
                addInventoryMutation.mutate({ itemName, serialNumber, branch: branch as any, room, description, photoUrl });
              } else {
                setDemoInventory([{ id: Date.now(), inventoryCode, itemName, serialNumber, branch, room, description, photoUrl }, ...demoInventory]);
                setShowAddInvModal(false);
                setToast("Barang inventaris ditambahkan (mode demo).");
                window.setTimeout(() => setToast(""), 3000);
              }
            }} className="mt-5 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Nama Barang</label>
                <input required name="itemName" placeholder="Contoh: Projector Epson" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Cabang</label>
                  <select name="branch" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400">
                    <option value="Puri">Puri</option>
                    <option value="HOB">HOB</option>
                    <option value="LOT">LOT</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Ruangan</label>
                  <input required name="room" placeholder="Contoh: Auditorium Utama" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Nomor Seri / Serial Number</label>
                <input name="serialNumber" placeholder="Contoh: SN-99821" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Keterangan / Deskripsi</label>
                <textarea name="description" placeholder="Keterangan kondisi atau spesifikasi..." className="h-20 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Upload Foto (URL / Galeri / Kamera)</label>
                <div className="flex gap-2">
                  <input name="photoUrl" placeholder="https://... atau pilih file" className="h-11 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
                  <input type="file" accept="image/*" capture="environment" onChange={async (ev) => {
                    const file = ev.target.files?.[0];
                    if (!file) return;
                    const fd = new FormData();
                    fd.append("file", file);
                    try {
                      const res = await fetch("/api/upload", { method: "POST", body: fd });
                      const data = await res.json();
                      if (data?.url) {
                        const inputEl = (ev.target.previousElementSibling as HTMLInputElement);
                        if (inputEl) inputEl.value = data.url;
                        setToast("Foto berhasil diunggah.");
                        window.setTimeout(() => setToast(""), 3000);
                      }
                    } catch (e) {
                      setToast("Gagal mengunggah foto.");
                    }
                  }} className="hidden" id="camera-upload-input" />
                  <Button type="button" variant="outline" onClick={() => document.getElementById("camera-upload-input")?.click()} className="h-11 border-amber-200 text-amber-800 hover:bg-amber-50">Kamera / Galeri</Button>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setShowAddInvModal(false)}>Batal</Button>
                <Button type="submit" className="bg-[#17233d] text-white hover:bg-[#223252]">Simpan & Generate Kode</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-amber-200 bg-[#fffdf8] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-100 pb-4">
              <h2 className="text-xl font-semibold text-slate-900">Edit Data Karyawan</h2>
              <button type="button" onClick={() => { setShowEditModal(false); setEditingStaff(null); }} className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const personName = String(fd.get("personName") || "");
              const divisi = String(fd.get("divisi") || "");
              const jabatan = String(fd.get("jabatan") || "");
              const canManageRoomBooking = fd.get("canManageRoomBooking") === "on";
              const status = String(fd.get("status") || "Aktif") as "Aktif" | "Terminate";

              setDemoStaffList(demoStaffList.map(st => st.id === editingStaff.id ? {
                ...st,
                name: personName,
                divisi,
                jabatan,
                canManageRoomBooking,
                status,
              } : st));
              setShowEditModal(false);
              setEditingStaff(null);
              setToast("Data karyawan berhasil diperbarui.");
              window.setTimeout(() => setToast(""), 3000);
            }} className="mt-5 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Nama</label>
                <input required name="personName" defaultValue={editingStaff.name} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Divisi</label>
                <input required name="divisi" defaultValue={editingStaff.divisi} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Jabatan</label>
                <input required name="jabatan" defaultValue={editingStaff.jabatan} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Status</label>
                <select name="status" defaultValue={editingStaff.status} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400">
                  <option value="Aktif">Aktif</option>
                  <option value="Terminate">Terminate</option>
                </select>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <input type="checkbox" name="canManageRoomBooking" id="edit-room-booking" defaultChecked={editingStaff.canManageRoomBooking} className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500" />
                <label htmlFor="edit-room-booking" className="text-sm font-medium text-slate-700">Boleh kelola Pemesanan Ruangan (setujui / tolak / edit jam)</label>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => { setShowEditModal(false); setEditingStaff(null); }}>Batal</Button>
                <Button type="submit" className="bg-[#17233d] text-white hover:bg-[#223252]">Simpan Perubahan</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingInv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-amber-200 bg-[#fffdf8] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-100 pb-4">
              <h2 className="text-xl font-semibold text-slate-900">Edit Barang Inventaris</h2>
              <button type="button" onClick={() => setEditingInv(null)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const branch = String(fd.get("branch") || editingInv.branch);
              const itemName = String(fd.get("itemName") || "");
              const serialNumber = String(fd.get("serialNumber") || "");
              const room = String(fd.get("room") || "");
              const description = String(fd.get("description") || "");
              const photoUrl = String(fd.get("photoUrl") || "");

              if (isLiveAdmin) {
                updateInventoryMutation.mutate({ id: editingInv.id, itemName, serialNumber, branch: branch as any, room, description, photoUrl });
              } else {
                setDemoInventory(demoInventory.map(i => i.id === editingInv.id ? { ...i, itemName, serialNumber, branch, room, description, photoUrl } : i));
                setEditingInv(null);
                setToast("Barang diperbarui (mode demo).");
                window.setTimeout(() => setToast(""), 3000);
              }
            }} className="mt-5 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Kode Inventaris (Tetap)</label>
                <input disabled defaultValue={editingInv.inventoryCode} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm text-slate-500" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Nama Barang</label>
                <input required name="itemName" defaultValue={editingInv.itemName} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Cabang</label>
                  <select name="branch" defaultValue={editingInv.branch} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400">
                    <option value="Puri">Puri</option>
                    <option value="HOB">HOB</option>
                    <option value="LOT">LOT</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Ruangan</label>
                  <input required name="room" defaultValue={editingInv.room} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Nomor Seri</label>
                <input name="serialNumber" defaultValue={editingInv.serialNumber} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Keterangan</label>
                <textarea name="description" defaultValue={editingInv.description} className="h-20 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Foto (URL)</label>
                <input name="photoUrl" defaultValue={editingInv.photoUrl} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setEditingInv(null)}>Batal</Button>
                <Button type="submit" className="bg-[#17233d] text-white hover:bg-[#223252]">Simpan Perubahan</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
