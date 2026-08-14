import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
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
  ImageIcon,
  LayoutDashboard,
  LogOut,
  Package,
  Menu,
  MoreHorizontal,
  Search,
  AlertTriangle,
  ClipboardList,
  LayoutGrid,
  List,
  ChevronUp,
  ShieldCheck,
  Sparkles,
  UserRound,
  CloudUpload,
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

const navGroups = [
  { label: "Utama", items: [{ label: "Ringkasan", icon: LayoutDashboard }] },
  { label: "Manajemen", items: [{ label: "Kelola Karyawan", icon: UsersRound }, { label: "Kelola Admin", icon: ShieldCheck }] },
  { label: "Tugas", items: [{ label: "Tambah Tugas", icon: ClipboardList }, { label: "Tugas Rutin", icon: Clock3 }, { label: "Kategori Tugas", icon: WalletCards }, { label: "Kalender Tugas", icon: CalendarDays }, { label: "Laporan Tugas", icon: FileText }] },
  { label: "Laporan", items: [{ label: "Laporan Kehadiran", icon: FileSpreadsheet }] },
  { label: "Absensi", items: [{ label: "Absensi Detail", icon: Clock3 }, { label: "Kinerja Kehadiran", icon: BarChart3 }, { label: "Persetujuan Cuti", icon: FileCheck2 }] },
  { label: "Operasional", items: [{ label: "Inventaris", icon: Package }, { label: "Pengajuan Barang", icon: FileText }, { label: "Backup Google Drive", icon: CloudUpload }] },
];

function createAddStaffForm() {
  return {
    personName: "",
    divisi: "",
    jabatan: "Staff",
    accessCode: `EMP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    annualLeaveBalance: "12",
    canManageRoomBooking: false,
    canManageInventory: false,
  };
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
  const { user, loading: authLoading, logout } = useAuth({ redirectOnUnauthenticated: true });
  const [, setLocation] = useLocation();
  const isLiveAdmin = Boolean(user && user.role === "admin") && !authLoading;
  const accessDenied = Boolean(user && user.role !== "admin") && !authLoading;
  const [activeNav, setActiveNav] = useState("Ringkasan");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openNavGroups, setOpenNavGroups] = useState<Record<string, boolean>>({ Manajemen: true, Laporan: true, Absensi: true, Operasional: true });
  const [period, setPeriod] = useState("11–15 Agustus 2026");
  const [query, setQuery] = useState("");
  const [staffSearch, setStaffSearch] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState("Semua status");
  const [taskStaffFilter, setTaskStaffFilter] = useState("Semua karyawan");
  const [taskViewMode, setTaskViewMode] = useState<"grid" | "list">("list");
  const [taskForm, setTaskForm] = useState({ title: "", description: "", categoryId: "", dueDate: "", dueTime: "17:00", priority: "Sedang", staffId: "", staffName: "" });
  const [routineForm, setRoutineForm] = useState({ title: "", description: "", categoryId: "", priority: "Sedang", staffId: "", staffName: "", dayOfWeek: "senin", timeStr: "16:00" });
  const [categoryForm, setCategoryForm] = useState({ categoryName: "" });
  const [subcategoryForm, setSubcategoryForm] = useState({ parentId: "", subCategoryName: "" });
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [editingSubcategoryId, setEditingSubcategoryId] = useState<number | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [calendarStaffFilter, setCalendarStaffFilter] = useState("Semua karyawan");
  const [annualLeaveDraft, setAnnualLeaveDraft] = useState<Record<number, string>>({});
  const [taskReviewState, setTaskReviewState] = useState<Record<number, { hasCommunication: boolean; hasCreativity: boolean; isAccurate: boolean; isOnTime: boolean; isDelayed: boolean; notes: string; estimatedDueDate: string }>>({});
  const [requestStates, setRequestStates] = useState<Record<number, "Menunggu" | "Disetujui" | "Ditolak">>({});
  const [leaveNoteDraft, setLeaveNoteDraft] = useState<Record<number, string>>({});
  const [itemNoteDraft, setItemNoteDraft] = useState<Record<number, string>>({});
  const [toast, setToast] = useState("");
  const [backupFolderId, setBackupFolderId] = useState("");
  const [backupSpreadsheetId, setBackupSpreadsheetId] = useState("");
  const [backupLastRun, setBackupLastRun] = useState<{ generatedAt: string; rowCount: number; destinations: Array<{ kind: "drive" | "sheet"; id: string; name: string; url: string; serviceAccountEmail: string }> } | null>(null);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [addStaffForm, setAddStaffForm] = useState(() => createAddStaffForm());
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [demoStaffList, setDemoStaffList] = useState<any[]>([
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
  const backupMutation = trpc.backup.backupToGoogle.useMutation({
    onSuccess: (result) => {
      setBackupLastRun(result);
      setToast(`Backup berhasil dibuat: ${result.rowCount} baris data.`);
      window.setTimeout(() => setToast(""), 5000);
    },
    onError: (error) => {
      setToast(`Backup gagal: ${error.message}`);
      window.setTimeout(() => setToast(""), 6000);
    },
  });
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
  const staffProfilesQuery = trpc.attendance.listStaffProfiles.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const tasksQuery = trpc.tasks.listTasks.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const categoryQuery = trpc.tasks.listCategories.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const recurringQuery = trpc.tasks.listRecurringTasks.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const calendarRange = useMemo(() => {
    const [year, month] = calendarMonth.split("-").map(Number);
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return { startDate: `${calendarMonth}-01`, endDate: `${calendarMonth}-${String(lastDay).padStart(2, "0")}` };
  }, [calendarMonth]);
  const calendarQueryInput = useMemo(() => ({ ...calendarRange, staffId: calendarStaffFilter === "Semua karyawan" ? undefined : calendarStaffFilter }), [calendarRange, calendarStaffFilter]);
  const calendarTasksQuery = trpc.tasks.calendarTasks.useQuery(calendarQueryInput, { enabled: isLiveAdmin, retry: false });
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
  const updateAdminPermissionsMutation = trpc.attendance.updateAdminPermissions.useMutation({
    onSuccess: () => {
      adminsQuery.refetch();
      setToast("Hak akses menu admin berhasil diperbarui.");
      window.setTimeout(() => setToast(""), 3000);
    },
    onError: (err) => {
      setToast("Gagal memperbarui hak akses: " + err.message);
      window.setTimeout(() => setToast(""), 4000);
    }
  });
  const addStaffMutation = trpc.attendance.addStaff.useMutation({
    onSuccess: async (result) => { await staffProfilesQuery.refetch(); setShowAddStaffModal(false); setToast(result.message); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal menambah karyawan: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const updateStaffMutation = trpc.attendance.updateStaffDetails.useMutation({
    onSuccess: async (result) => { await staffProfilesQuery.refetch(); setShowEditModal(false); setEditingStaff(null); setToast(result.message); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal memperbarui karyawan: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const deleteStaffMutation = trpc.attendance.deleteStaff.useMutation({
    onSuccess: async (result) => { await staffProfilesQuery.refetch(); setToast(result.message); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal menghapus karyawan: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const inventoryAccessMutation = trpc.attendance.setInventoryAccess.useMutation({
    onSuccess: async () => { await staffProfilesQuery.refetch(); setToast("Akses inventaris karyawan diperbarui."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal memperbarui akses inventaris: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const annualLeaveMutation = trpc.attendance.setAnnualLeaveBalance.useMutation({
    onSuccess: async () => { await staffProfilesQuery.refetch(); setToast("Saldo cuti tahunan diperbarui."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal memperbarui saldo cuti: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const reviewTaskMutation = trpc.tasks.reviewAndCompleteTask.useMutation({
    onSuccess: async () => { await tasksQuery.refetch(); setToast("Tugas diselesaikan dan penilaian KPI tersimpan."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal menyimpan review tugas: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const delayTaskMutation = trpc.tasks.setTaskDelayed.useMutation({
    onSuccess: async () => { await tasksQuery.refetch(); setToast("Tugas dikembalikan kepada staff dengan estimasi baru."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal mengembalikan tugas: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const createTaskMutation = trpc.tasks.adminAssignTask.useMutation({
    onSuccess: async () => { await tasksQuery.refetch(); await calendarTasksQuery.refetch(); setTaskForm({ title: "", description: "", categoryId: "", dueDate: "", dueTime: "17:00", priority: "Sedang", staffId: "", staffName: "" }); setToast("Tugas berhasil ditambahkan ke daftar karyawan."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal menambah tugas: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const createRoutineMutation = trpc.tasks.createRecurringTask.useMutation({
    onSuccess: async () => { await recurringQuery.refetch(); await calendarTasksQuery.refetch(); setRoutineForm({ title: "", description: "", categoryId: "", priority: "Sedang", staffId: "", staffName: "", dayOfWeek: "senin", timeStr: "16:00" }); setToast("Tugas rutin berhasil disimpan dan akan dibuat otomatis pada kalender staff."); window.setTimeout(() => setToast(""), 4000); },
    onError: (err) => { setToast("Gagal menambah tugas rutin: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const addCategoryMutation = trpc.tasks.addCategory.useMutation({
    onSuccess: async () => { await categoryQuery.refetch(); setCategoryForm({ categoryName: "" }); setToast("Kategori utama berhasil ditambahkan."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal menambah kategori: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const updateCategoryMutation = trpc.tasks.updateCategory.useMutation({
    onSuccess: async () => { await categoryQuery.refetch(); setEditingCategoryId(null); setCategoryForm({ categoryName: "" }); setToast("Kategori utama berhasil diperbarui."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal memperbarui kategori: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const deleteCategoryMutation = trpc.tasks.deleteCategory.useMutation({
    onSuccess: async () => { await categoryQuery.refetch(); setToast("Kategori utama berhasil dihapus."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal menghapus kategori: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const addSubcategoryMutation = trpc.tasks.addSubcategory.useMutation({
    onSuccess: async () => { await categoryQuery.refetch(); setSubcategoryForm({ parentId: "", subCategoryName: "" }); setToast("Subkategori berhasil ditambahkan."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal menambah subkategori: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const updateSubcategoryMutation = trpc.tasks.updateSubcategory.useMutation({
    onSuccess: async () => { await categoryQuery.refetch(); setEditingSubcategoryId(null); setSubcategoryForm({ parentId: "", subCategoryName: "" }); setToast("Subkategori berhasil diperbarui."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal memperbarui subkategori: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const deleteSubcategoryMutation = trpc.tasks.deleteSubcategory.useMutation({
    onSuccess: async () => { await categoryQuery.refetch(); setToast("Subkategori berhasil dihapus."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal menghapus subkategori: " + err.message); window.setTimeout(() => setToast(""), 4000); },
  });
  const deleteRoutineMutation = trpc.tasks.deleteRecurringTask.useMutation({
    onSuccess: async () => { await recurringQuery.refetch(); setToast("Tugas rutin berhasil dihapus."); window.setTimeout(() => setToast(""), 3000); },
    onError: (err) => { setToast("Gagal menghapus tugas rutin: " + err.message); window.setTimeout(() => setToast(""), 4000); },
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
  const visibleStaffProfiles = useMemo(() => isLiveAdmin ? (staffProfilesQuery.data ?? []) : demoStaffList, [isLiveAdmin, staffProfilesQuery.data, demoStaffList]);
  const filteredStaffProfiles = useMemo(() => visibleStaffProfiles.filter((staff: any) => `${staff.personName ?? staff.name} ${staff.divisi ?? ""} ${staff.jabatan ?? ""} ${staff.accessCode ?? ""}`.toLowerCase().includes(staffSearch.toLowerCase())), [visibleStaffProfiles, staffSearch]);
  const liveTasks = tasksQuery.data ?? [];
  const taskStaffOptions = useMemo(() => Array.from(new Set(liveTasks.map((task) => task.staffName))), [liveTasks]);
  const assignableStaffOptions = useMemo(() => (staffProfilesQuery.data ?? []).filter((staff: any) => staff.status === "Aktif").map((staff: any) => ({ id: String(staff.userId), name: staff.personName })), [staffProfilesQuery.data]);
  const filteredTasks = useMemo(() => liveTasks.filter((task) => (taskStatusFilter === "Semua status" || task.status === taskStatusFilter) && (taskStaffFilter === "Semua karyawan" || task.staffName === taskStaffFilter)), [liveTasks, taskStatusFilter, taskStaffFilter]);
  const averageKpi = useMemo(() => {
    const scores = liveTasks.map((task) => Number.parseFloat(String(task.kpiScore ?? "").split("/")[0])).filter((score) => Number.isFinite(score));
    return scores.length ? (scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1) : "—";
  }, [liveTasks]);
  const liveRequests = useMemo(() => (leaveQuery.data ?? []).map((request) => ({
    id: request.id,
    name: request.personName,
    initials: request.personName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
    type: "Pengajuan cuti",
    period: `${request.startDate}–${request.endDate}`,
    days: `${Math.max(1, Math.floor((Date.parse(request.endDate) - Date.parse(request.startDate)) / 86400000) + 1)} hari`,
    submitted: new Date(request.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
    reason: request.reason,
    userId: request.userId,
    adminNote: request.adminNote,
    backendStatus: request.status,
  })), [leaveQuery.data]);
  const activeRequests = isLiveAdmin ? liveRequests : leaveRequests;
  
  const demoItemRequests = [
    { id: 101, name: "Dimas Pratama", initials: "DP", itemName: "Kertas A4 80gsm (5 Rim)", branch: "Puri", room: "Ruang Admin", quantity: 5, price: "Rp 275.000", submitted: "14 Agu 2026", description: "Keperluan cetak laporan bulanan", adminNote: undefined, backendStatus: "pending" },
    { id: 102, name: "Alya Rahmawati", initials: "AR", itemName: "Toner Printer HP LaserJet", branch: "HOB LOT", room: "Ruang Kasir", quantity: 1, price: "Rp 850.000", submitted: "13 Agu 2026", description: "Toner habis untuk cetak nota pelanggan", adminNote: undefined, backendStatus: "pending" },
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
    adminNote: req.adminNote,
    backendStatus: req.status,
  })), [itemRequestsQuery.data]);

  const activeItemRequests = isLiveAdmin ? liveItemRequests : demoItemRequests;
  const pendingLeaveCount = isLiveAdmin ? liveRequests.filter((request) => request.backendStatus === "pending").length : 3;
  const pendingItemCount = isLiveAdmin ? activeItemRequests.filter((request) => request.backendStatus === "pending").length : 2;
  const pendingReviewCount = isLiveAdmin ? liveTasks.filter((task) => task.status === "Submit Done").length : 1;
  const pendingCount = pendingLeaveCount;
  const filteredStaff = useMemo(() => activeStaff.filter((staff) => `${staff.name} ${staff.role}`.toLowerCase().includes(query.toLowerCase())), [activeStaff, query]);
  const liveAverage = liveStaff.length ? Math.round(liveStaff.reduce((sum, staff) => sum + staff.attendanceRate, 0) / liveStaff.length) : 0;
  const displayTrend = isLiveAdmin ? [{ label: "Periode", value: liveAverage, present: `${liveStaff.reduce((sum, staff) => sum + staff.presentDays, 0)} hari hadir` }] : attendanceTrend;
  const attendanceRowsForView = isLiveAdmin ? liveStaff.map((staff) => ({ date: analyticsQuery.data?.attendanceOverview.dateRangeStart && analyticsQuery.data?.attendanceOverview.dateRangeEnd ? `${analyticsQuery.data.attendanceOverview.dateRangeStart}–${analyticsQuery.data.attendanceOverview.dateRangeEnd}` : period, staff: staff.name, id: "Person ID terpetakan", in: `${staff.presentDays} hari hadir`, out: `${staff.presentDays + staff.incomplete} hari terukur`, status: staff.attendanceRate >= 85 ? "Hadir" : "Perlu perhatian" })) : attendanceRows;
  const displayedPeriod = isLiveAdmin && analyticsQuery.data?.attendanceOverview.dateRangeStart && analyticsQuery.data?.attendanceOverview.dateRangeEnd ? `${analyticsQuery.data.attendanceOverview.dateRangeStart}–${analyticsQuery.data.attendanceOverview.dateRangeEnd}` : period;
  const calendarCells = useMemo(() => {
    const [year, month] = calendarMonth.split("-").map(Number);
    const firstDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const byDate = new Map<string, any[]>();
    for (const task of calendarTasksQuery.data ?? []) {
      const key = task.dueDate.slice(0, 10);
      byDate.set(key, [...(byDate.get(key) ?? []), task]);
    }
    return { year, month, lastDay, leading: (firstDay + 6) % 7, byDate };
  }, [calendarMonth, calendarTasksQuery.data]);

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      setLocation("/");
    }
  };

  const adminDisplayName = user?.name?.trim() || "Admin";
  const adminInitials = adminDisplayName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "AD";

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f4eb] px-6 text-center">
        <div className="rounded-2xl border border-amber-200 bg-white p-8 shadow-sm">
          <ShieldCheck className="mx-auto h-8 w-8 text-amber-700" />
          <p className="mt-3 text-sm font-semibold text-slate-900">Memverifikasi sesi Admin…</p>
          <p className="mt-1 text-xs text-slate-500">Mohon tunggu sebentar.</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f4eb] px-6 text-center">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-8 shadow-sm">
          <ShieldCheck className="mx-auto h-8 w-8 text-amber-700" />
          <h1 className="mt-3 text-xl font-semibold text-slate-950">Login Admin diperlukan</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Portal Admin hanya dapat dibuka setelah email Owner atau Admin Whitelist berhasil diverifikasi.</p>
          <Button type="button" onClick={() => startLogin()} className="mt-5 bg-[#17233d] text-white hover:bg-[#223252]">Login dengan email</Button>
          <Button type="button" variant="outline" onClick={() => setLocation("/")} className="ml-2 mt-5 border-amber-200">Kembali</Button>
        </div>
      </div>
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f4eb] px-6 text-center">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <ShieldCheck className="mx-auto h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-xl font-semibold text-slate-950">Akses Admin belum diberikan</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Email <span className="font-medium text-slate-700">{user.email || "akun ini"}</span> belum terdaftar sebagai Owner atau Admin/HR pada whitelist.</p>
          <Button type="button" onClick={() => void handleLogout()} className="mt-5 bg-[#17233d] text-white hover:bg-[#223252]">Keluar dan gunakan akun lain</Button>
        </div>
      </div>
    );
  }

  const updateRequest = (id: number, status: "Disetujui" | "Ditolak", note = "") => {
    if (isLiveAdmin) {
      updateLeaveMutation.mutate({ requestId: id, status: status === "Disetujui" ? "approved" : "rejected", adminNote: note || undefined });
      return;
    }
    setRequestStates((current) => ({ ...current, [id]: status }));
    setToast(status === "Disetujui" ? "Pengajuan cuti disetujui dalam mode demo." : "Pengajuan cuti ditolak dalam mode demo.");
    window.setTimeout(() => setToast(""), 3000);
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#f8f4eb] text-slate-900">
      <SacredGeometryBackground />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1560px] pt-10">
        <aside className={`fixed inset-y-10 left-0 z-40 flex w-72 flex-col overflow-y-auto border-r border-amber-100 bg-[#fffdf8]/95 px-5 py-6 shadow-xl backdrop-blur-md transition-transform lg:sticky lg:top-10 lg:h-[calc(100vh-2.5rem)] lg:translate-x-0 lg:shadow-none ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="mb-10 flex items-center gap-3 px-3"><SacredMark /><div><p className="text-[10px] uppercase tracking-[0.2em] text-amber-700">Precision Portal</p><p className="font-semibold text-slate-900">Admin / HR</p></div></div>
          <div className="mb-8 rounded-2xl bg-[#17233d] p-4 text-white"><div className="flex items-center gap-3"><Avatar className="h-11 w-11 border border-amber-200/70 bg-amber-100"><AvatarFallback className="bg-amber-100 text-sm font-semibold text-[#17233d]">{adminInitials}</AvatarFallback></Avatar><div><p className="text-sm font-semibold">{adminDisplayName}</p><p className="text-xs text-slate-300">HR Administrator</p></div></div><div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-300"><span>Access level</span><span className="font-medium text-amber-200">Full access</span></div></div>
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Workspace</p>
          <nav className="space-y-4">
            {navGroups.map((group) => {
              const isExpandable = group.items.length > 1;
              const isOpen = openNavGroups[group.label] ?? true;
              return <div key={group.label}>
                {group.label !== "Utama" && <button type="button" onClick={() => isExpandable && setOpenNavGroups((current) => ({ ...current, [group.label]: !isOpen }))} className="mb-1 flex w-full items-center justify-between px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">{group.label}{isExpandable ? (isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />) : null}</button>}
                {(group.label === "Utama" || isOpen) && <div className="space-y-1">{group.items.map(({ label, icon: Icon }) => <button key={label} type="button" onClick={() => { setActiveNav(label); setMobileMenuOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${activeNav === label ? "bg-amber-50 font-semibold text-amber-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}><Icon className={`h-4 w-4 ${activeNav === label ? "text-amber-700" : "text-slate-400"}`} />{label}{label === "Persetujuan Cuti" && pendingCount > 0 && <span className="ml-auto rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white">{pendingCount}</span>}{label === "Pengajuan Barang" && activeItemRequests.filter((request) => request.backendStatus === "pending").length > 0 && <span className="ml-auto rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white">{activeItemRequests.filter((request) => request.backendStatus === "pending").length}</span>}{label === "Laporan Tugas" && pendingReviewCount > 0 && <span className="ml-auto rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-semibold text-white">{pendingReviewCount}</span>}</button>)}</div>}
              </div>;
            })}
          </nav>
          <div className="sticky bottom-0 z-10 mt-auto bg-[#fffdf8]/95 pt-4 backdrop-blur-sm">
            <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4"><div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800"><ShieldCheck className="h-4 w-4 text-amber-700" />Data terkelola aman</div><p className="text-xs leading-5 text-slate-500">Perubahan persetujuan dan saldo cuti tercatat untuk audit HR.</p></div>
            <button type="button" onClick={() => { void handleLogout(); }} className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"><LogOut className="h-4 w-4" />Keluar dari portal</button>
          </div>
        </aside>
        {mobileMenuOpen && <button type="button" aria-label="Tutup menu" onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 z-30 bg-slate-900/20 lg:hidden" />}

        <main className="min-w-0 flex-1 px-4 pb-10 sm:px-8 lg:px-10">
          <header className="flex items-center justify-between border-b border-amber-100/80 py-5 lg:py-7"><div className="flex items-center gap-3"><Button type="button" variant="outline" size="icon" onClick={() => setMobileMenuOpen(true)} className="border-amber-200 bg-white/70 lg:hidden"><Menu className="h-4 w-4" /></Button><div><p className="text-xs font-medium uppercase tracking-[0.18em] text-amber-700">{displayedPeriod}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Pusat kendali kehadiran</h1></div></div><div className="flex items-center gap-3"><div className="hidden items-center gap-2 rounded-xl border border-amber-100 bg-white/70 px-3 py-2 text-xs text-slate-500 sm:flex"><Activity className={`h-3.5 w-3.5 ${isLiveAdmin ? "text-emerald-600" : "text-slate-400"}`} />{isLiveAdmin ? "Data live dari CSV terbaru" : "Data contoh untuk pratinjau"}</div><Button type="button" variant="outline" size="icon" className="border-amber-200 bg-white/70"><MoreHorizontal className="h-4 w-4" /></Button><Avatar className="h-10 w-10 border border-amber-200 bg-amber-50"><AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">{adminInitials}</AvatarFallback></Avatar></div></header>

          {(authLoading || accessDenied || (isLiveAdmin && (analyticsQuery.isError || leaveQuery.isError))) && <div className={`rounded-2xl border px-4 py-3 text-sm ${authLoading ? "border-slate-200 bg-white/80 text-slate-600" : accessDenied || analyticsQuery.isError || leaveQuery.isError ? "border-rose-200 bg-rose-50 text-rose-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>{authLoading ? "Memeriksa akses admin…" : accessDenied ? "Akun ini dapat melihat mockup, tetapi tidak memiliki akses Portal Admin produksi." : `Data admin belum dapat dimuat: ${analyticsQuery.error?.message ?? leaveQuery.error?.message ?? "periksa konfigurasi dataset terbaru."}`}</div>}

          <section className="flex flex-col gap-4 py-7 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-sm font-medium text-amber-700">Ringkasan operasional</p><h2 className="text-2xl font-semibold tracking-tight text-slate-950">Selamat pagi, {adminDisplayName}</h2><p className="mt-2 text-sm text-slate-500">Pantau kehadiran, cuti, dan tindak lanjut tim dalam satu layar.</p></div><div className="flex items-center gap-2"><div className="relative"><CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700" /><select value={period} onChange={(event) => setPeriod(event.target.value)} className="h-10 appearance-none rounded-xl border border-amber-200 bg-white py-2 pl-9 pr-9 text-sm text-slate-700 shadow-sm outline-none focus:border-amber-400"><option>11–15 Agustus 2026</option><option>01–15 Agustus 2026</option><option>01–31 Juli 2026</option></select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /></div><Button type="button" className="h-10 bg-[#17233d] text-white hover:bg-[#223252]"><FileBarChart className="mr-2 h-4 w-4" />Export laporan</Button></div></section>

          {activeNav === "Ringkasan" && <>
            <section className="mb-5 rounded-2xl border border-amber-200 bg-[#fff8e8] p-4 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><div className="mb-3 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-700" /><div><p className="text-sm font-semibold text-slate-900">Permintaan yang perlu ditindaklanjuti</p><p className="text-xs text-slate-500">Semua pengajuan staff muncul di sini sebelum data ringkasan lainnya.</p></div></div><div className="grid gap-3 md:grid-cols-3"><button type="button" onClick={() => setActiveNav("Persetujuan Cuti")} className="flex items-center justify-between rounded-xl border border-white bg-white/80 p-3 text-left transition hover:border-amber-300 hover:bg-white"><span><span className="block text-xs text-slate-500">Permintaan cuti</span><span className="mt-1 block text-xl font-semibold text-slate-950">{pendingLeaveCount}</span></span><FileCheck2 className="h-5 w-5 text-amber-700" /></button><button type="button" onClick={() => setActiveNav("Laporan Tugas")} className="flex items-center justify-between rounded-xl border border-white bg-white/80 p-3 text-left transition hover:border-amber-300 hover:bg-white"><span><span className="block text-xs text-slate-500">Review tugas</span><span className="mt-1 block text-xl font-semibold text-slate-950">{pendingReviewCount}</span></span><ClipboardList className="h-5 w-5 text-amber-700" /></button><button type="button" onClick={() => setActiveNav("Pengajuan Barang")} className="flex items-center justify-between rounded-xl border border-white bg-white/80 p-3 text-left transition hover:border-amber-300 hover:bg-white"><span><span className="block text-xs text-slate-500">Pengajuan barang</span><span className="mt-1 block text-xl font-semibold text-slate-950">{pendingItemCount}</span></span><Package className="h-5 w-5 text-amber-700" /></button></div></section>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard icon={Sparkles} label="KPI rata-rata tim" value={isLiveAdmin ? (averageKpi === "—" ? "Belum ada" : `${averageKpi}/5`) : "4,3/5"} detail="Prioritas evaluasi kinerja" trend={isLiveAdmin ? undefined : "+0,4 bulan ini"} tone="gold" />
              <MetricCard icon={CheckCircle2} label="Hadir hari ini" value={isLiveAdmin ? String(liveStaff.reduce((total, staff) => total + staff.presentDays, 0)) : "27"} detail={isLiveAdmin ? "Berdasarkan CSV terbaru" : "90% dari total staff"} trend={isLiveAdmin ? undefined : "+4,2% vs kemarin"} tone="green" />
              <MetricCard icon={UsersRound} label="Total staff aktif" value={isLiveAdmin ? String(analyticsQuery.data?.attendanceOverview.totalEmployees ?? 0) : "30"} detail={isLiveAdmin ? "Dari data absensi terbaru" : "Dari 32 akun terdaftar"} trend={isLiveAdmin ? undefined : "+2 bulan ini"} tone="blue" />
              <MetricCard icon={AlertTriangle} label="Perlu perhatian" value={isLiveAdmin ? String(liveStaff.filter((staff) => staff.attendanceRate < 85).length) : "5"} detail="Kehadiran atau tugas yang perlu ditindaklanjuti" trend={isLiveAdmin ? undefined : "-2 dari kemarin"} tone="purple" />
            </section>
          </>}

          {activeNav === "Kelola Karyawan" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">Manajemen Karyawan & Hak Akses</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Kelola nama, divisi, jabatan, kode akses, saldo cuti, dan izin menu Inventaris setiap karyawan.</p>
                    <div className="relative mt-3 w-full max-w-md"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={staffSearch} onChange={(event) => setStaffSearch(event.target.value)} placeholder="Cari nama, divisi, atau kode akses" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-amber-400" /></div>
                  </div>
                  <Button type="button" onClick={() => { setAddStaffForm(createAddStaffForm()); setShowAddStaffModal(true); }} className="bg-[#17233d] text-white hover:bg-[#223252]">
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
                        <th className="px-5 py-4 font-medium">Inventaris</th>
                        <th className="px-5 py-4 font-medium">Cuti Tahunan</th>
                        <th className="px-5 py-4 font-medium">Status</th>
                        <th className="px-5 py-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStaffProfiles.map((st: any) => (
                        <tr key={st.id} className="hover:bg-amber-50/30">
                          <td className="px-5 py-4 font-medium text-slate-900">{st.personName ?? st.name}</td>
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
                          <td className="px-5 py-4"><label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={Boolean(st.canManageInventory)} onChange={(event) => { if (isLiveAdmin) inventoryAccessMutation.mutate({ staffId: st.id, canManageInventory: event.target.checked }); else setDemoStaffList((current) => current.map((item) => item.id === st.id ? { ...item, canManageInventory: event.target.checked } : item)); }} className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500" /><span>{st.canManageInventory ? "Aktif" : "Nonaktif"}</span></label></td>
                          <td className="px-5 py-4"><div className="flex items-center gap-2"><input type="number" min="0" max="366" value={annualLeaveDraft[st.id] ?? String(st.annualLeaveBalance ?? 12)} onChange={(event) => setAnnualLeaveDraft((current) => ({ ...current, [st.id]: event.target.value }))} className="h-9 w-20 rounded-lg border border-slate-200 px-2 text-sm outline-none focus:border-amber-400" /><Button type="button" size="sm" variant="ghost" onClick={() => annualLeaveMutation.mutate({ userId: st.userId, annualLeaveBalance: Number(annualLeaveDraft[st.id] ?? st.annualLeaveBalance ?? 12) })} className="text-xs text-amber-700 hover:bg-amber-50">Simpan</Button></div></td>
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
                                const nextStatus = st.status === "Aktif" ? "Terminate" : "Aktif";
                                if (isLiveAdmin) updateStaffMutation.mutate({ staffId: st.id, personName: st.personName, divisi: st.divisi, jabatan: st.jabatan, canManageRoomBooking: Boolean(st.canManageRoomBooking), canManageInventory: Boolean(st.canManageInventory), status: nextStatus });
                                else setDemoStaffList((current) => current.map((item) => item.id === st.id ? { ...item, status: nextStatus } : item));
                              }} className={st.status === "Aktif" ? "border-rose-200 text-xs text-rose-700 hover:bg-rose-50" : "border-emerald-200 text-xs text-emerald-700 hover:bg-emerald-50"}>
                                {st.status === "Aktif" ? "Terminate" : "Aktifkan"}
                              </Button>
                              <Button type="button" size="sm" variant="outline" onClick={() => { if (window.confirm(`Hapus data ${st.personName ?? st.name}?`)) { if (isLiveAdmin) deleteStaffMutation.mutate({ staffId: st.id }); else setDemoStaffList((current) => current.filter((item) => item.id !== st.id)); } }} className="border-rose-200 text-xs text-rose-700 hover:bg-rose-50">Hapus</Button>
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

          {activeNav === "Laporan Kehadiran" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Laporan Kehadiran dari CSV</CardTitle><p className="mt-1 text-xs text-slate-500">Upload data mentah absensi, pilih rentang periode, lalu proses menjadi laporan Excel per karyawan.</p></CardHeader><CardContent className="p-5"><AttendanceUploader /></CardContent></Card>
            </section>
          )}

          {activeNav === "Absensi Detail" && <section className="space-y-5"><Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="text-base">Absensi seluruh staff</CardTitle><p className="mt-1 text-xs text-slate-500">Periode aktif: {period}. Data berasal dari CSV terakhir yang diunggah.</p></div><div className="relative w-full sm:w-64"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama staff" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-amber-400" /></div></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[760px] text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400"><tr><th className="px-5 py-4 font-medium">Tanggal</th><th className="px-5 py-4 font-medium">Staff</th><th className="px-5 py-4 font-medium">Check-in</th><th className="px-5 py-4 font-medium">Check-out</th><th className="px-5 py-4 font-medium">Status</th><th className="px-5 py-4 font-medium">Keterangan</th><th className="px-5 py-4 font-medium">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{attendanceRowsForView.filter((row) => `${row.staff} ${row.id}`.toLowerCase().includes(query.toLowerCase())).map((row) => <tr key={`${row.date}-${row.id}`} className="hover:bg-amber-50/30"><td className="px-5 py-4 text-slate-600">{row.date}</td><td className="px-5 py-4"><p className="font-medium text-slate-800">{row.staff}</p><p className="text-xs text-slate-400">{row.id}</p></td><td className="px-5 py-4 text-slate-600">{row.in}</td><td className="px-5 py-4 text-slate-600">{row.out}</td><td className="px-5 py-4"><StatusBadge status={row.status} /></td><td className="px-5 py-4 text-xs font-medium"><span className={row.status === "Belum checkout" || row.status === "Tidak hadir" || row.status === "Perlu perhatian" ? "text-rose-700" : "text-slate-400"}>{row.status === "Belum checkout" ? "Perlu perhatian: belum checkout" : row.status === "Tidak hadir" ? "Perlu perhatian: tidak ada rekaman" : row.status === "Terlambat" ? "Perlu perhatian: datang terlambat" : "Tidak ada catatan"}</span></td><td className="px-5 py-4"><Button type="button" size="sm" variant="ghost" className="text-xs text-amber-700 hover:bg-amber-50">Detail</Button></td></tr>)}</tbody></table></CardContent></Card></section>}

          {activeNav === "Kinerja Kehadiran" && <section className="space-y-5"><Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="flex flex-col gap-1 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="text-base">Analitik performa kehadiran</CardTitle><p className="mt-1 text-xs text-slate-500">Gunakan metrik ini sebagai sinyal tindak lanjut, bukan penilaian tunggal.</p></div><Badge className="w-fit border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-50">Ambang perhatian &lt; 85%</Badge></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[720px] text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400"><tr><th className="px-5 py-4 font-medium">Staff</th><th className="px-5 py-4 font-medium">Kehadiran</th><th className="px-5 py-4 font-medium">Terlambat</th><th className="px-5 py-4 font-medium">Tidak lengkap</th><th className="px-5 py-4 font-medium">Tren</th><th className="px-5 py-4 font-medium">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredStaff.map((staff) => <tr key={staff.name} className="hover:bg-amber-50/30"><td className="px-5 py-4"><div className="flex items-center gap-3"><Avatar className="h-9 w-9 border border-amber-100 bg-amber-50"><AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">{staff.initials}</AvatarFallback></Avatar><div><p className="font-medium text-slate-800">{staff.name}</p><p className="text-xs text-slate-400">{staff.role}</p></div></div></td><td className="px-5 py-4"><div className="flex items-center gap-3"><span className={`font-semibold ${staff.tone === "rose" ? "text-rose-700" : staff.tone === "amber" ? "text-amber-700" : "text-emerald-700"}`}>{staff.attendance}</span><div className="h-1.5 w-20 rounded-full bg-slate-100"><div className={`h-full rounded-full ${staff.tone === "rose" ? "bg-rose-400" : staff.tone === "amber" ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: staff.attendance }} /></div></div></td><td className="px-5 py-4 text-slate-600">{staff.late} kali</td><td className="px-5 py-4 text-slate-600">{staff.incomplete} hari</td><td className="px-5 py-4">{staff.trend === "up" ? <ArrowUpRight className="h-4 w-4 text-emerald-600" /> : <ArrowDownRight className="h-4 w-4 text-rose-600" />}</td><td className="px-5 py-4"><Badge className={staff.tone === "rose" ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50" : staff.tone === "amber" ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50" : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50"}>{staff.tone === "rose" ? "Perlu tindak lanjut" : staff.tone === "amber" ? "Pantau" : "Stabil"}</Badge></td></tr>)}</tbody></table></CardContent></Card></section>}

          {activeNav === "Persetujuan Cuti" && (
            <section className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3"><MetricCard icon={FileText} label="Menunggu keputusan" value={String(pendingLeaveCount)} detail="Pengajuan aktif" tone="purple" /><MetricCard icon={CheckCircle2} label="Sudah direspons" value={String(activeRequests.filter((request) => (requestStates[request.id] ?? ("backendStatus" in request && request.backendStatus === "pending" ? "Menunggu" : "Disetujui")) !== "Menunggu").length)} detail="Disetujui atau ditolak" tone="green" /><MetricCard icon={WalletCards} label="Saldo cuti tim" value={isLiveAdmin ? `${(staffProfilesQuery.data ?? []).reduce((sum, profile) => sum + Number(profile.annualLeaveBalance ?? 0), 0)} hari` : "78 hari"} detail="Dapat diubah di Kelola Karyawan" tone="gold" /></div>
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Antrian pengajuan cuti</CardTitle><p className="mt-1 text-xs text-slate-500">Periksa periode, alasan, saldo, dan berikan keterangan sebelum mengambil keputusan.</p></CardHeader><CardContent className="space-y-4 p-5">{activeRequests.filter((request) => (requestStates[request.id] ?? ("backendStatus" in request && request.backendStatus === "pending" ? "Menunggu" : "Disetujui")) === "Menunggu").map((request) => { const profile = (staffProfilesQuery.data ?? []).find((item) => item.userId === (request as any).userId); return <div key={request.id} className="rounded-2xl border border-amber-200 bg-[#fffdf8] p-4"><div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"><div><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-slate-900">{request.name}</p><Badge className="border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50">{request.type}</Badge></div><p className="mt-2 text-sm text-slate-600">{request.period} · {request.days}</p><p className="mt-1 text-xs text-slate-400">Diajukan {request.submitted} · {request.reason}</p>{profile && <p className="mt-2 text-xs font-medium text-emerald-700">Saldo tersedia: {profile.annualLeaveBalance} hari</p>}</div><div className="flex min-w-[230px] flex-col gap-2"><textarea value={leaveNoteDraft[request.id] ?? ""} onChange={(event) => setLeaveNoteDraft((current) => ({ ...current, [request.id]: event.target.value }))} placeholder="Keterangan Admin (opsional, wajib diisi saat menolak)" className="h-20 rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-amber-400" /><div className="flex justify-end gap-2"><Button type="button" size="sm" onClick={() => updateRequest(request.id, "Disetujui", leaveNoteDraft[request.id])} className="bg-emerald-700 text-white hover:bg-emerald-800"><Check className="mr-1.5 h-3.5 w-3.5" />Setujui</Button><Button type="button" size="sm" variant="outline" onClick={() => { if (!leaveNoteDraft[request.id]?.trim()) { setToast("Keterangan wajib diisi untuk penolakan cuti."); window.setTimeout(() => setToast(""), 3000); return; } updateRequest(request.id, "Ditolak", leaveNoteDraft[request.id]); }} className="border-rose-200 text-rose-700 hover:bg-rose-50"><X className="mr-1.5 h-3.5 w-3.5" />Tolak</Button></div></div></div></div>; })}{activeRequests.filter((request) => (requestStates[request.id] ?? ("backendStatus" in request && request.backendStatus === "pending" ? "Menunggu" : "Disetujui")) === "Menunggu").length === 0 && <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">Tidak ada pengajuan cuti yang menunggu keputusan.</div>}</CardContent></Card>
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Riwayat respons cuti</CardTitle><p className="mt-1 text-xs text-slate-500">Pengajuan yang sudah disetujui atau ditolak ditampilkan di tabel histori.</p></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[760px] text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400"><tr><th className="px-5 py-4 font-medium">Karyawan</th><th className="px-5 py-4 font-medium">Periode</th><th className="px-5 py-4 font-medium">Keterangan Pengajuan</th><th className="px-5 py-4 font-medium">Status</th><th className="px-5 py-4 font-medium">Catatan Admin</th></tr></thead><tbody className="divide-y divide-slate-100">{activeRequests.filter((request) => (requestStates[request.id] ?? ("backendStatus" in request && request.backendStatus === "pending" ? "Menunggu" : "Disetujui")) !== "Menunggu").map((request) => { const status = requestStates[request.id] ?? ("backendStatus" in request && request.backendStatus === "rejected" ? "Ditolak" : "Disetujui"); return <tr key={request.id}><td className="px-5 py-4 font-medium text-slate-800">{request.name}</td><td className="px-5 py-4 text-slate-600">{request.period} · {request.days}</td><td className="px-5 py-4 text-slate-600">{request.reason}</td><td className="px-5 py-4"><Badge className={status === "Disetujui" ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50" : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50"}>{status}</Badge></td><td className="px-5 py-4 text-xs text-slate-500">{leaveNoteDraft[request.id] || (request as any).adminNote || "—"}</td></tr>; })}</tbody></table></CardContent></Card>
            </section>
          )}

          {activeNav === "Pengajuan Barang" && (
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
                            </p>{req.adminNote && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">Keputusan Admin: {req.adminNote}</p>}
                          </div>
                        </div>
                        <div className="flex min-w-[250px] flex-col gap-2 lg:shrink-0"><textarea value={itemNoteDraft[req.id] ?? ""} onChange={(event) => setItemNoteDraft((current) => ({ ...current, [req.id]: event.target.value }))} placeholder="Keterangan Admin (opsional, wajib saat menolak)" className="h-16 rounded-xl border border-slate-200 bg-white p-2.5 text-xs outline-none focus:border-amber-400" />
                          <div className="flex items-center justify-end gap-2"><Badge className={status === "Menunggu" ? "border-amber-200 bg-amber-50 text-amber-700" : status === "Disetujui" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}>
                            {status}
                          </Badge>
                          {status === "Menunggu" && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                  if (isLiveAdmin) {
                                    updateItemMutation.mutate({ requestId: req.id, status: "approved", adminNote: itemNoteDraft[req.id] || undefined });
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
                                    if (!itemNoteDraft[req.id]?.trim()) { setToast("Keterangan wajib diisi untuk penolakan pengajuan barang."); window.setTimeout(() => setToast(""), 3000); return; }
                                    updateItemMutation.mutate({ requestId: req.id, status: "rejected", adminNote: itemNoteDraft[req.id] });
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

          {activeNav === "Tambah Tugas" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Tambah Tugas untuk Karyawan</CardTitle><p className="mt-1 text-xs text-slate-500">Atasan dapat mengirim tugas satu kali dengan kategori, deadline, prioritas, dan estimasi waktu yang jelas.</p></CardHeader>
                <CardContent className="p-5"><form className="grid gap-4 md:grid-cols-2" onSubmit={(event) => { event.preventDefault(); if (!taskForm.title || !taskForm.categoryId || !taskForm.staffId || !taskForm.dueDate) { setToast("Lengkapi nama tugas, kategori, karyawan, dan tanggal estimasi."); window.setTimeout(() => setToast(""), 3500); return; } createTaskMutation.mutate({ title: taskForm.title, description: taskForm.description || undefined, categoryId: Number(taskForm.categoryId), dueDate: `${taskForm.dueDate} ${taskForm.dueTime}`, priority: taskForm.priority as any, staffId: taskForm.staffId, staffName: taskForm.staffName }); }}>
                  <label className="md:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Nama tugas</span><input required value={taskForm.title} onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))} placeholder="Contoh: Doa setia dan persiapan ibadah" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400" /></label>
                  <label className="md:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Deskripsi pekerjaan</span><textarea value={taskForm.description} onChange={(event) => setTaskForm((current) => ({ ...current, description: event.target.value }))} placeholder="Jelaskan hasil yang diharapkan dan konteks tugas." className="min-h-24 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-amber-400" /></label>
                  <label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Karyawan tujuan</span><select required value={taskForm.staffId} onChange={(event) => { const selected = assignableStaffOptions.find((staff) => staff.id === event.target.value); setTaskForm((current) => ({ ...current, staffId: event.target.value, staffName: selected?.name ?? "" })); }} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option value="">Pilih karyawan</option>{assignableStaffOptions.map((staff) => <option key={staff.id} value={staff.id}>{staff.name}</option>)}</select></label>
                  <label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Kategori & subkategori</span><select required value={taskForm.categoryId} onChange={(event) => setTaskForm((current) => ({ ...current, categoryId: event.target.value }))} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option value="">Pilih kategori</option>{(categoryQuery.data ?? []).map((category: any) => <option key={category.id} value={category.id}>{category.parentId ? `${category.categoryName} · ${category.subCategoryName}` : category.categoryName}</option>)}</select></label>
                  <label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Estimasi tanggal selesai</span><input required type="date" value={taskForm.dueDate} onChange={(event) => setTaskForm((current) => ({ ...current, dueDate: event.target.value }))} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400" /></label>
                  <label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Estimasi waktu</span><input type="time" value={taskForm.dueTime} onChange={(event) => setTaskForm((current) => ({ ...current, dueTime: event.target.value }))} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400" /></label>
                  <label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Prioritas</span><select value={taskForm.priority} onChange={(event) => setTaskForm((current) => ({ ...current, priority: event.target.value }))} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option>Rendah</option><option>Sedang</option><option>Tinggi</option><option>Darurat</option></select></label>
                  <div className="flex items-end justify-end md:col-span-2"><Button type="submit" disabled={createTaskMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{createTaskMutation.isPending ? "Menyimpan..." : "Simpan & Tugaskan"}</Button></div>
                </form></CardContent>
              </Card>
            </section>
          )}

          {activeNav === "Tugas Rutin" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Tambah Tugas Rutin</CardTitle><p className="mt-1 text-xs text-slate-500">Tugas rutin dibuat idempoten berdasarkan tanggal occurrence, sehingga tidak dibuat dua kali pada kalender staff.</p></CardHeader>
                <CardContent className="p-5"><form className="grid gap-4 md:grid-cols-2" onSubmit={(event) => { event.preventDefault(); if (!routineForm.title || !routineForm.categoryId || !routineForm.staffId) { setToast("Lengkapi nama tugas, kategori, dan karyawan tujuan."); window.setTimeout(() => setToast(""), 3500); return; } createRoutineMutation.mutate({ ...routineForm, description: routineForm.description || undefined, categoryId: Number(routineForm.categoryId), priority: routineForm.priority as any }); }}>
                  <label className="md:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Nama tugas rutin</span><input required value={routineForm.title} onChange={(event) => setRoutineForm((current) => ({ ...current, title: event.target.value }))} placeholder="Contoh: Doa setia" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400" /></label>
                  <label className="md:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Deskripsi</span><textarea value={routineForm.description} onChange={(event) => setRoutineForm((current) => ({ ...current, description: event.target.value }))} placeholder="Catatan pelaksanaan tugas rutin." className="min-h-20 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-amber-400" /></label>
                  <label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Karyawan tujuan</span><select required value={routineForm.staffId} onChange={(event) => { const selected = assignableStaffOptions.find((staff) => staff.id === event.target.value); setRoutineForm((current) => ({ ...current, staffId: event.target.value, staffName: selected?.name ?? "" })); }} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option value="">Pilih karyawan</option>{assignableStaffOptions.map((staff) => <option key={staff.id} value={staff.id}>{staff.name}</option>)}</select></label>
                  <label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Kategori & subkategori</span><select required value={routineForm.categoryId} onChange={(event) => setRoutineForm((current) => ({ ...current, categoryId: event.target.value }))} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option value="">Pilih kategori</option>{(categoryQuery.data ?? []).map((category: any) => <option key={category.id} value={category.id}>{category.parentId ? `${category.categoryName} · ${category.subCategoryName}` : category.categoryName}</option>)}</select></label>
                  <label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Pengulangan</span><select value={routineForm.dayOfWeek} onChange={(event) => setRoutineForm((current) => ({ ...current, dayOfWeek: event.target.value }))} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option value="senin">Setiap Senin</option><option value="selasa">Setiap Selasa</option><option value="rabu">Setiap Rabu</option><option value="kamis">Setiap Kamis</option><option value="jumat">Setiap Jumat</option><option value="sabtu">Setiap Sabtu</option><option value="minggu">Setiap Minggu</option><option value="daily">Setiap hari</option></select></label>
                  <label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Jam pelaksanaan</span><input required type="time" value={routineForm.timeStr} onChange={(event) => setRoutineForm((current) => ({ ...current, timeStr: event.target.value }))} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400" /></label>
                  <label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Prioritas</span><select value={routineForm.priority} onChange={(event) => setRoutineForm((current) => ({ ...current, priority: event.target.value }))} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option>Rendah</option><option>Sedang</option><option>Tinggi</option><option>Darurat</option></select></label>
                  <div className="flex items-end justify-end md:col-span-2"><Button type="submit" disabled={createRoutineMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{createRoutineMutation.isPending ? "Menyimpan..." : "Simpan Tugas Rutin"}</Button></div>
                </form></CardContent>
              </Card>
              <Card className="border-amber-100/90 bg-white/90"><CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Daftar tugas rutin aktif</CardTitle></CardHeader><CardContent className="p-5"><div className="space-y-3">{(recurringQuery.data ?? []).length === 0 ? <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">Belum ada tugas rutin.</p> : (recurringQuery.data ?? []).map((routine: any) => <div key={routine.id} className="flex flex-col gap-3 rounded-xl border border-amber-100 bg-[#fffdf8] p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold text-slate-900">{routine.title}</p><p className="mt-1 text-xs text-slate-500">{routine.staffName} · {routine.dayOfWeek} · {routine.timeStr} · {routine.priority}</p><p className="mt-1 text-xs text-slate-400">{routine.description || "Tanpa deskripsi"}</p></div><Button type="button" size="sm" variant="outline" onClick={() => deleteRoutineMutation.mutate({ id: routine.id })} className="border-rose-200 text-rose-700 hover:bg-rose-50">Hapus</Button></div>)}</div></CardContent></Card>
            </section>
          )}

          {activeNav === "Kategori Tugas" && (
            <section className="space-y-5">
              <div className="grid gap-5 xl:grid-cols-2">
                <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                  <CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Tambah Kategori Utama</CardTitle><p className="mt-1 text-xs text-slate-500">Buat kelompok tugas terlebih dahulu, misalnya Operasional atau Pelayanan.</p></CardHeader>
                  <CardContent className="p-5"><form className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (!categoryForm.categoryName.trim()) return; if (editingCategoryId) updateCategoryMutation.mutate({ id: editingCategoryId, categoryName: categoryForm.categoryName.trim() }); else addCategoryMutation.mutate({ categoryName: categoryForm.categoryName.trim() }); }}>
                    <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Nama kategori utama</span><input required value={categoryForm.categoryName} onChange={(event) => setCategoryForm({ categoryName: event.target.value })} placeholder="Contoh: Operasional" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" /></label>
                    <div className="flex justify-end gap-2"><Button type="submit" disabled={addCategoryMutation.isPending || updateCategoryMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{editingCategoryId ? "Simpan Kategori" : "Tambah Kategori"}</Button>{editingCategoryId && <Button type="button" variant="outline" onClick={() => { setEditingCategoryId(null); setCategoryForm({ categoryName: "" }); }}>Batal</Button>}</div>
                  </form></CardContent>
                </Card>
                <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                  <CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Tambah Subkategori</CardTitle><p className="mt-1 text-xs text-slate-500">Pilih kategori utama yang sudah dibuat, kemudian tambahkan subkategori di bawahnya.</p></CardHeader>
                  <CardContent className="p-5"><form className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (!subcategoryForm.parentId || !subcategoryForm.subCategoryName.trim()) return; if (editingSubcategoryId) updateSubcategoryMutation.mutate({ id: editingSubcategoryId, parentId: Number(subcategoryForm.parentId), subCategoryName: subcategoryForm.subCategoryName.trim() }); else addSubcategoryMutation.mutate({ parentId: Number(subcategoryForm.parentId), subCategoryName: subcategoryForm.subCategoryName.trim() }); }}>
                    <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Kategori utama</span><select required value={subcategoryForm.parentId} onChange={(event) => setSubcategoryForm((current) => ({ ...current, parentId: event.target.value }))} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option value="">Pilih kategori utama</option>{(categoryQuery.data ?? []).filter((category: any) => category.parentId === null && !category.subCategoryName).map((category: any) => <option key={category.id} value={category.id}>{category.categoryName}</option>)}</select></label>
                    <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Nama subkategori</span><input required value={subcategoryForm.subCategoryName} onChange={(event) => setSubcategoryForm((current) => ({ ...current, subCategoryName: event.target.value }))} placeholder="Contoh: Purchasing" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" /></label>
                    <div className="flex justify-end gap-2"><Button type="submit" disabled={addSubcategoryMutation.isPending || updateSubcategoryMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{editingSubcategoryId ? "Simpan Subkategori" : "Tambah Subkategori"}</Button>{editingSubcategoryId && <Button type="button" variant="outline" onClick={() => { setEditingSubcategoryId(null); setSubcategoryForm({ parentId: "", subCategoryName: "" }); }}>Batal</Button>}</div>
                  </form></CardContent>
                </Card>
              </div>
              <Card className="border-amber-100/90 bg-white/90"><CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Daftar Kategori dan Subkategori</CardTitle><p className="mt-1 text-xs text-slate-500">Kategori utama dapat dihapus setelah seluruh subkategorinya dihapus.</p></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[680px] text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400"><tr><th className="px-5 py-4 font-medium">Kategori utama</th><th className="px-5 py-4 font-medium">Subkategori</th><th className="px-5 py-4 text-right font-medium">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{(categoryQuery.data ?? []).map((category: any) => { const isRoot = category.parentId === null && !category.subCategoryName; const parent = category.parentId ? (categoryQuery.data ?? []).find((item: any) => item.id === category.parentId) : null; return <tr key={category.id}><td className={`px-5 py-4 ${isRoot ? "font-semibold text-slate-900" : "pl-9 text-slate-500"}`}>{isRoot ? category.categoryName : `↳ ${parent?.categoryName ?? category.categoryName}`}</td><td className="px-5 py-4 text-slate-600">{isRoot ? <span className="text-xs text-slate-400">Kategori utama</span> : category.subCategoryName}</td><td className="px-5 py-4"><div className="flex justify-end gap-2">{isRoot ? <><Button type="button" size="sm" variant="outline" onClick={() => { setEditingCategoryId(category.id); setCategoryForm({ categoryName: category.categoryName }); }} className="border-amber-200 text-amber-800">Edit</Button><Button type="button" size="sm" variant="outline" onClick={() => deleteCategoryMutation.mutate({ id: category.id })} className="border-rose-200 text-rose-700">Hapus</Button></> : <><Button type="button" size="sm" variant="outline" onClick={() => { setEditingSubcategoryId(category.id); setSubcategoryForm({ parentId: String(category.parentId), subCategoryName: category.subCategoryName ?? "" }); }} className="border-amber-200 text-amber-800">Edit</Button><Button type="button" size="sm" variant="outline" onClick={() => deleteSubcategoryMutation.mutate({ id: category.id })} className="border-rose-200 text-rose-700">Hapus</Button></>}</div></td></tr>; })}</tbody></table></CardContent></Card>
            </section>
          )}

          {activeNav === "Kalender Tugas" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="text-base">Kalender Tugas Seluruh Karyawan</CardTitle><p className="mt-1 text-xs text-slate-500">Semua tugas satu kali dan occurrence tugas rutin tampil per bulan. Gunakan filter untuk meninjau satu karyawan.</p></div><div className="flex flex-wrap gap-2"><input type="month" value={calendarMonth} onChange={(event) => setCalendarMonth(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400" /><select value={calendarStaffFilter} onChange={(event) => setCalendarStaffFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option>Semua karyawan</option>{assignableStaffOptions.map((staff) => <option key={staff.id} value={staff.id}>{staff.name}</option>)}</select></div></CardHeader><CardContent className="p-4"><div className="mb-3 grid grid-cols-7 gap-2 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400"><span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span></div><div className="grid grid-cols-7 gap-2">{Array.from({ length: calendarCells.leading }).map((_, index) => <div key={`empty-${index}`} className="min-h-24 rounded-xl bg-slate-50/50" />)}{Array.from({ length: calendarCells.lastDay }).map((_, index) => { const day = index + 1; const dateKey = `${calendarMonth}-${String(day).padStart(2, "0")}`; const dayTasks = calendarCells.byDate.get(dateKey) ?? []; return <div key={dateKey} className="min-h-24 rounded-xl border border-slate-100 bg-white p-2"><p className="text-xs font-semibold text-slate-500">{day}</p><div className="mt-1 space-y-1">{dayTasks.slice(0, 3).map((task: any) => <div key={task.id} className="rounded-lg bg-amber-50 px-2 py-1 text-[10px] leading-4 text-amber-900" title={`${task.staffName} · ${task.title}`}><p className="truncate font-semibold">{task.title}</p><p className="truncate text-amber-700">{task.staffName}</p></div>)}{dayTasks.length > 3 && <p className="text-[10px] text-slate-400">+{dayTasks.length - 3} tugas lain</p>}</div></div>; })}</div></CardContent></Card>
            </section>
          )}

          {activeNav === "Laporan Tugas" && (
            <section className="space-y-5">
              <Card className="border-amber-100/95 bg-white/95 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="border-b border-slate-100 pb-4">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                    <div>
                      <CardTitle className="text-lg">Laporan Tugas & Review Atasan</CardTitle>
                      <p className="mt-1 text-xs text-slate-500">Filter tugas berdasarkan karyawan, status, atau deadline. Tugas yang dikirim untuk review dapat diverifikasi melalui foto sebelum diselesaikan.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select value={taskStaffFilter} onChange={(event) => setTaskStaffFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-amber-400"><option>Semua karyawan</option>{taskStaffOptions.map((staffName) => <option key={staffName}>{staffName}</option>)}</select>
                      <select value={taskStatusFilter} onChange={(event) => setTaskStatusFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-amber-400"><option>Semua status</option><option>Dalam Proses</option><option>Submit Done</option><option>Tertunda</option><option>Selesai</option><option>Terlambat</option></select>
                      <div className="flex rounded-xl border border-slate-200 bg-white p-1"><button type="button" onClick={() => setTaskViewMode("list")} className={`rounded-lg p-2 ${taskViewMode === "list" ? "bg-[#17233d] text-white" : "text-slate-500 hover:bg-slate-50"}`} aria-label="Tampilan daftar"><List className="h-4 w-4" /></button><button type="button" onClick={() => setTaskViewMode("grid")} className={`rounded-lg p-2 ${taskViewMode === "grid" ? "bg-[#17233d] text-white" : "text-slate-500 hover:bg-slate-50"}`} aria-label="Tampilan grid"><LayoutGrid className="h-4 w-4" /></button></div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs"><Badge className="border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50">{isLiveAdmin ? `${filteredTasks.length} tugas ditemukan` : "3 tugas contoh"}</Badge><Badge className="border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-50">Rata-rata KPI: {isLiveAdmin ? `${averageKpi}/5` : "4,3/5"}</Badge><Badge className="border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50">Review pending: {pendingReviewCount}</Badge></div>
                </CardHeader>
                <CardContent className="p-5">
                  <div className={taskViewMode === "grid" ? "grid gap-4 xl:grid-cols-2" : "space-y-4"}>
                    {(isLiveAdmin ? filteredTasks : [
                      { id: 101, staffName: "Rafi Nugraha", title: "Penyusunan Jadwal Ibadah Raya Minggu", description: "Menyusun jadwal dan materi pendukung ibadah.", status: "Submit Done", dueDate: "2026-08-15", priority: "Tinggi", proofPhotoUrl: "", kpiScore: null, adminReviewNotes: null, adminEstimatedDueDate: null },
                      { id: 102, staffName: "Alya Rahmawati", title: "Rekonsiliasi Keuangan Bulanan Cabang Puri", description: "Rekonsiliasi transaksi dan laporan bulanan.", status: "Dalam Proses", dueDate: "2026-08-18", priority: "Sedang", proofPhotoUrl: "", kpiScore: "3/5", adminReviewNotes: null, adminEstimatedDueDate: null },
                      { id: 103, staffName: "Nadia Putri", title: "Maintenance Sound System Utama", description: "Pemeriksaan perangkat audio utama.", status: "Terlambat", dueDate: "2026-08-12", priority: "Tinggi", proofPhotoUrl: "", kpiScore: "2/5", adminReviewNotes: "Menunggu koordinasi teknis.", adminEstimatedDueDate: "2026-08-19" },
                    ]).map((task: any) => {
                      const draft = taskReviewState[task.id] ?? { hasCommunication: Boolean(task.hasCommunication), hasCreativity: Boolean(task.hasCreativity), isAccurate: true, isOnTime: task.status !== "Terlambat", isDelayed: Boolean(task.isDelayedForOther), notes: task.adminReviewNotes ?? "", estimatedDueDate: task.adminEstimatedDueDate ?? task.dueDate ?? "" };
                      const score = Number((Number(draft.hasCommunication) + Number(draft.hasCreativity) + Number(draft.isAccurate) * 2 + Number(draft.isOnTime)).toFixed(1));
                      const isSubmitted = task.status === "Submit Done" || task.status === "Terlambat";
                      const isLate = task.status === "Terlambat" || (task.dueDate && new Date(`${task.dueDate}T23:59:59`) < new Date() && task.status !== "Selesai");
                      const updateDraft = (patch: Partial<typeof draft>) => setTaskReviewState((current) => ({ ...current, [task.id]: { ...draft, ...patch } }));
                      return (
                        <article key={task.id} className="rounded-2xl border border-amber-200/75 bg-[#fffdf8] p-5 shadow-sm">
                          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge className="border-amber-200 bg-amber-100 text-amber-900 hover:bg-amber-100">{task.staffName}</Badge><Badge className={task.status === "Selesai" ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50" : task.status === "Submit Done" ? "border-amber-200 bg-amber-500 text-white hover:bg-amber-500" : isLate ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50" : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-50"}>{isLate && task.status !== "Selesai" ? "Terlambat" : task.status}</Badge><Badge className="border-slate-200 bg-white text-slate-600 hover:bg-white">Prioritas {task.priority ?? "Sedang"}</Badge></div><h3 className="mt-3 text-base font-semibold text-slate-950">{task.title}</h3><p className="mt-1 text-xs text-slate-500">Deadline: {task.dueDate ? new Date(`${task.dueDate}T00:00:00`).toLocaleDateString("id-ID") : "Belum diatur"}{task.adminEstimatedDueDate ? ` · Estimasi Admin: ${new Date(`${task.adminEstimatedDueDate}T00:00:00`).toLocaleDateString("id-ID")}` : ""}</p><p className="mt-2 text-sm leading-6 text-slate-600">{task.description || "Tidak ada deskripsi pekerjaan."}</p></div>
                            <div className="flex items-center gap-3 lg:shrink-0"><div className="text-right"><p className="text-[10px] uppercase tracking-wider text-slate-400">Nilai KPI</p><p className="text-2xl font-bold text-amber-700">{task.kpiScore ?? `${score}/5`}</p></div>{task.proofPhotoUrl ? <img src={task.proofPhotoUrl} alt={`Bukti ${task.title}`} className="h-16 w-16 rounded-xl border border-amber-200 object-cover" /> : <div className="flex h-16 w-16 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 text-slate-400"><ImageIcon className="h-5 w-5" /><span className="mt-1 text-[9px]">Tanpa foto</span></div>}</div>
                          </div>
                          <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_1.1fr]">
                            <div className="rounded-xl border border-amber-100 bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wider text-slate-700">Bukti pekerjaan</p>{task.proofPhotoUrl ? <a href={task.proofPhotoUrl} target="_blank" rel="noreferrer" className="mt-3 block text-xs font-medium text-amber-700 hover:underline">Buka foto bukti yang dikirim staff</a> : <p className="mt-3 text-xs text-slate-400">Staff belum mengirim foto bukti pekerjaan.</p>}{task.adminReviewNotes && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">Catatan terakhir: {task.adminReviewNotes}</p>}</div>
                            <div className="rounded-xl border border-amber-100 bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wider text-slate-700">Penilaian KPI sebelum tugas diselesaikan</p><div className="mt-3 grid gap-2 sm:grid-cols-2"><label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs"><input type="checkbox" checked={draft.hasCommunication} onChange={(event) => updateDraft({ hasCommunication: event.target.checked })} className="rounded text-amber-600" />Komunikasi bidang terkait <span className="ml-auto text-slate-400">1 pt</span></label><label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs"><input type="checkbox" checked={draft.hasCreativity} onChange={(event) => updateDraft({ hasCreativity: event.target.checked })} className="rounded text-amber-600" />Kreativitas & inovasi <span className="ml-auto text-slate-400">1 pt</span></label><label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs"><input type="checkbox" checked={draft.isAccurate} onChange={(event) => updateDraft({ isAccurate: event.target.checked })} className="rounded text-amber-600" />Ketepatan hasil kerja <span className="ml-auto text-slate-400">2 pt</span></label><label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs"><input type="checkbox" checked={draft.isOnTime} onChange={(event) => updateDraft({ isOnTime: event.target.checked })} className="rounded text-amber-600" />Tepat waktu <span className="ml-auto text-slate-400">1 pt</span></label></div><div className="mt-3 grid gap-3 sm:grid-cols-2"><textarea value={draft.notes} onChange={(event) => updateDraft({ notes: event.target.value })} placeholder="Catatan review atau alasan pengembalian" className="h-20 w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-amber-400" /><input type="date" value={draft.estimatedDueDate} onChange={(event) => updateDraft({ estimatedDueDate: event.target.value })} className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-amber-400" aria-label="Estimasi tanggal selesai dari Admin" /></div><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-slate-500">Grade sementara: <strong className="text-amber-700">{score >= 4.5 ? "A" : score >= 3.5 ? "B" : score >= 2.5 ? "C" : "D"}</strong> ({score}/5)</span><div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={() => delayTaskMutation.mutate({ id: task.id, notes: draft.notes || "Mohon lengkapi pekerjaan sesuai catatan Admin.", estimatedDueDate: draft.estimatedDueDate || undefined })} className="border-amber-300 text-xs text-amber-800 hover:bg-amber-50">Kembalikan ke Staff</Button>{isSubmitted && <Button type="button" size="sm" onClick={() => reviewTaskMutation.mutate({ id: task.id, hasCommunication: draft.hasCommunication ? 1 : 0, hasCreativity: draft.hasCreativity ? 1 : 0, isAccurate: draft.isAccurate ? 1 : 0, isOnTime: draft.isOnTime ? 1 : 0, isDelayedForOther: draft.isDelayed ? 1 : 0, adminReviewNotes: draft.notes || undefined, adminEstimatedDueDate: draft.estimatedDueDate || undefined, kpiScore: `${score}/5` })} className="bg-[#17233d] text-xs text-white hover:bg-[#223252]">Selesaikan & Simpan KPI</Button>}</div></div></div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </section>
          )}
          {activeNav === "Backup Google Drive" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2"><CloudUpload className="h-5 w-5 text-amber-700" />Backup Data ke Google Drive & Google Sheets</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Amankan seluruh data absensi, cuti, inventaris, dan penilaian KPI ke Google Drive atau Google Spreadsheet secara berkala.</p>
                  </div>
                  <Button type="button" disabled={backupMutation.isPending} onClick={() => {
                    if (!backupFolderId.trim() && !backupSpreadsheetId.trim()) {
                      setToast("Isi Folder ID Drive atau Spreadsheet ID terlebih dahulu.");
                      window.setTimeout(() => setToast(""), 4000);
                      return;
                    }
                    backupMutation.mutate({
                      folderId: backupFolderId.trim() || undefined,
                      spreadsheetId: backupSpreadsheetId.trim() || undefined,
                    });
                  }} className="bg-[#17233d] text-white hover:bg-[#223252]">
                    <CloudUpload className="mr-2 h-4 w-4" />
                    {backupMutation.isPending ? "Menyinkronkan..." : "Sinkronkan Sekarang"}
                  </Button>
                </CardHeader>
                <CardContent className="space-y-6 p-6">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="rounded-2xl border border-amber-200/80 bg-[#fffdf8] p-5">
                      <h4 className="text-sm font-semibold text-slate-900">Google Drive Storage</h4>
                      <p className="mt-1 text-xs text-slate-500">Menyimpan snapshot database SQL (.sql / .json) ke folder khusus arsip gereja.</p>
                      <div className="mt-4 flex items-center justify-between text-xs font-medium text-emerald-700 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                        <span>Status: Terhubung</span>
                        <Check className="h-4 w-4" />
                      </div>
                    </div>
                    <div className="rounded-2xl border border-amber-200/80 bg-[#fffdf8] p-5">
                      <h4 className="text-sm font-semibold text-slate-900">Google Sheets Sync</h4>
                      <p className="mt-1 text-xs text-slate-500">Mengekspor laporan absensi dan KPI langsung ke Google Spreadsheet kolaboratif.</p>
                      <div className="mt-4 flex items-center justify-between text-xs font-medium text-emerald-700 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                        <span>Status: Siap Ekspor</span>
                        <Check className="h-4 w-4" />
                      </div>
                    </div>
                    <div className="rounded-2xl border border-amber-200/80 bg-[#fffdf8] p-5">
                      <h4 className="text-sm font-semibold text-slate-900">Akun Pemilik Arsip</h4>
                      <p className="mt-1 text-xs text-slate-500">Arsip otomatis diarahkan ke akun Google Owner utama.</p>
                      <div className="mt-4 text-xs font-semibold text-amber-900 bg-amber-50 p-2.5 rounded-xl border border-amber-200 truncate">
                        erwin.andrew87@gmail.com
                      </div>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="mb-4"><h5 className="font-semibold text-slate-900">Tujuan backup</h5><p className="mt-1 text-xs leading-5 text-slate-500">Masukkan ID folder Drive dan/atau ID spreadsheet yang sudah dibagikan kepada Service Account sebagai Editor. Kredensial tidak pernah dikirim ke browser.</p></div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="space-y-2 text-xs font-medium text-slate-700"><span>Folder ID Google Drive <span className="font-normal text-slate-400">(opsional)</span></span><input value={backupFolderId} onChange={(event) => setBackupFolderId(event.target.value)} placeholder="Contoh: 1AbCdEfGhIj..." className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-800 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100" /></label>
                      <label className="space-y-2 text-xs font-medium text-slate-700"><span>Spreadsheet ID <span className="font-normal text-slate-400">(opsional)</span></span><input value={backupSpreadsheetId} onChange={(event) => setBackupSpreadsheetId(event.target.value)} placeholder="Contoh: 1AbCdEfGhIj..." className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-800 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100" /></label>
                    </div>
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-5 text-slate-700"><strong className="text-slate-900">Cara menemukan ID:</strong> ID adalah bagian URL setelah <code>/folders/</code> untuk Drive atau setelah <code>/d/</code> untuk Google Sheets. Folder dan spreadsheet harus dibagikan kepada <code>sekretariat-backup@sekrefullsystem.iam.gserviceaccount.com</code> dengan akses <strong>Editor</strong>.</div>
                  </div>
                  {backupLastRun && <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h5 className="font-semibold text-emerald-900">Backup terakhir berhasil</h5><p className="mt-1 text-xs text-emerald-800">{backupLastRun.rowCount} baris data • {new Date(backupLastRun.generatedAt).toLocaleString("id-ID")}</p></div><CheckCircle2 className="h-5 w-5 text-emerald-700" /></div><div className="mt-4 grid gap-2 sm:grid-cols-2">{backupLastRun.destinations.map((destination) => <a key={`${destination.kind}-${destination.id}`} href={destination.url} target="_blank" rel="noreferrer" className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100">Buka {destination.kind === "drive" ? "file Google Drive" : `sheet ${destination.name}`} ↗</a>)}</div></div>}
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-xs leading-5 text-slate-700 space-y-2"><h5 className="font-semibold text-slate-900">Petunjuk keamanan</h5><p>Backup hanya dapat dijalankan oleh Admin. Proses ini membuat salinan baru dan tidak mengubah database aplikasi. Jangan memasukkan isi JSON Service Account ke halaman ini.</p></div>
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
                                          updateAdminPermissionsMutation.mutate({ id: admin.id, permissions: updated });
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
            <form autoComplete="off" onSubmit={(e) => {
              e.preventDefault();
              const personName = addStaffForm.personName.trim();
              const divisi = addStaffForm.divisi.trim();
              const jabatan = addStaffForm.jabatan.trim();
              const accessCode = addStaffForm.accessCode.trim().toUpperCase();
              const annualLeaveBalance = Number(addStaffForm.annualLeaveBalance);
              if (personName.length < 2 || divisi.length < 2 || jabatan.length < 2 || accessCode.length < 3 || !Number.isInteger(annualLeaveBalance) || annualLeaveBalance < 0 || annualLeaveBalance > 366) {
                setToast("Lengkapi data karyawan dan pastikan jumlah cuti berada pada rentang 0–366 hari.");
                window.setTimeout(() => setToast(""), 4000);
                return;
              }
              const payload = { personName, divisi, jabatan, accessCode, canManageRoomBooking: addStaffForm.canManageRoomBooking, canManageInventory: addStaffForm.canManageInventory, annualLeaveBalance, status: "Aktif" as const };
              if (isLiveAdmin) {
                addStaffMutation.mutate(payload);
              } else {
                setDemoStaffList([{ id: demoStaffList.length + 1, name: personName, divisi, jabatan, accessCode, canManageRoomBooking: addStaffForm.canManageRoomBooking, canManageInventory: addStaffForm.canManageInventory, annualLeaveBalance, status: "Aktif" }, ...demoStaffList]);
                setShowAddStaffModal(false);
                setToast(`Karyawan ${personName} berhasil ditambahkan.`);
                window.setTimeout(() => setToast(""), 3000);
              }
            }} className="mt-5 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Nama Karyawan</label>
                <input required autoComplete="off" name="personName" value={addStaffForm.personName} onChange={(event) => setAddStaffForm((current) => ({ ...current, personName: event.target.value }))} placeholder="Nama lengkap" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Divisi</label>
                <input required autoComplete="off" name="divisi" value={addStaffForm.divisi} onChange={(event) => setAddStaffForm((current) => ({ ...current, divisi: event.target.value }))} placeholder="Contoh: Pastoral, Multimedia, Operation" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Jabatan</label>
                <input required autoComplete="off" name="jabatan" value={addStaffForm.jabatan} onChange={(event) => setAddStaffForm((current) => ({ ...current, jabatan: event.target.value }))} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Kode Akses</label>
                <input required autoComplete="new-password" name="accessCode" value={addStaffForm.accessCode} onChange={(event) => setAddStaffForm((current) => ({ ...current, accessCode: event.target.value.toUpperCase() }))} placeholder="Contoh: EMP-0SZMI5" className="h-11 w-full rounded-xl border border-slate-200 px-3 font-mono text-sm uppercase outline-none focus:border-amber-400" />
                <p className="text-xs text-slate-500">Kode dibuat otomatis dan harus berbeda dari karyawan lain.</p>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Total Cuti Tahunan</label>
                <input required type="number" min="0" max="366" name="annualLeaveBalance" value={addStaffForm.annualLeaveBalance} onChange={(event) => setAddStaffForm((current) => ({ ...current, annualLeaveBalance: event.target.value }))} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <input type="checkbox" id="canManageRoomBooking" name="canManageRoomBooking" checked={addStaffForm.canManageRoomBooking} onChange={(event) => setAddStaffForm((current) => ({ ...current, canManageRoomBooking: event.target.checked }))} className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500" />
                <label htmlFor="canManageRoomBooking" className="text-sm font-medium text-slate-700">Boleh kelola Pemesanan Ruangan</label>
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="canManageInventory" name="canManageInventory" checked={addStaffForm.canManageInventory} onChange={(event) => setAddStaffForm((current) => ({ ...current, canManageInventory: event.target.checked }))} className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500" />
                <label htmlFor="canManageInventory" className="text-sm font-medium text-slate-700">Izinkan menu Inventaris di Portal Staff</label>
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
              const accessCode = String(fd.get("accessCode") || editingStaff.accessCode || "");
              const canManageRoomBooking = fd.get("canManageRoomBooking") === "on";
              const canManageInventory = fd.get("canManageInventory") === "on";
              const status = String(fd.get("status") || "Aktif") as "Aktif" | "Terminate";

              if (isLiveAdmin) {
                updateStaffMutation.mutate({ staffId: editingStaff.id, personName, divisi, jabatan, accessCode, canManageRoomBooking, canManageInventory, status });
              } else {
                setDemoStaffList((current) => current.map((st) => st.id === editingStaff.id ? { ...st, name: personName, divisi, jabatan, accessCode, canManageRoomBooking, canManageInventory, status } : st));
                setShowEditModal(false);
                setEditingStaff(null);
                setToast("Data karyawan berhasil diperbarui.");
                window.setTimeout(() => setToast(""), 3000);
              }
            }} className="mt-5 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Nama</label>
                <input required name="personName" defaultValue={editingStaff.personName ?? editingStaff.name} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Divisi</label>
                <input required name="divisi" defaultValue={editingStaff.divisi} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Kode Akses</label>
                <input required name="accessCode" defaultValue={editingStaff.accessCode} className="h-11 w-full rounded-xl border border-slate-200 px-3 font-mono text-sm uppercase outline-none focus:border-amber-400" />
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
                <label htmlFor="edit-room-booking" className="text-sm font-medium text-slate-700">Boleh kelola Pemesanan Ruangan</label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" name="canManageInventory" id="edit-inventory-access" defaultChecked={editingStaff.canManageInventory} className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500" />
                <label htmlFor="edit-inventory-access" className="text-sm font-medium text-slate-700">Izinkan menu Inventaris di Portal Staff</label>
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
