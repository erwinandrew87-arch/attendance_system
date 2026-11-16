import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { getRoomBookingDetails, getRoomBookingEventLabel, getRoomBookingReminderLabel } from "@/lib/roomBookingDisplay";
import { filterAndSortRoomBookings, getRoomBookingQueueCounts, type RoomBookingQueue, type RoomBookingSort } from "@/lib/roomBookingFilters";
import { filterDuplicateRoomBookings, getDuplicateRoomBookingIds, getRoomBookingConflictGroups } from "@/lib/roomBookingDuplicates";
import { buildAdminTaskPayload, type AdminTaskFormState } from "@/lib/adminTaskForm";
import { canReturnTaskForRevision, DEFAULT_MANUAL_KPI_SCORE, isTaskKpiFinalized } from "../../../server/taskMutationPolicy";
import { isAdminReviewedTask, reviewedMetricPercent } from "@/lib/kpiDisplay";
import { taskPhotoPreviewUrl } from "@/lib/taskPhotoPreview";
import { CopyableEvidenceLink, TaskConversationPanel } from "@/components/TaskConversationPanel";
import { buildIndividualKinerjaStaffPrintHtml, buildKinerjaStaffCsv, buildKinerjaStaffPrintHtml, formatReportPercent, type KinerjaStaffReportRow, type KinerjaStaffTaskReportItem } from "@/lib/kinerjaStaffReport";
import { filterAdminTaskReport, filterRealStaffRecords, taskMatchesOfficialStaff } from "@/lib/staffDirectory";
import { matchesAdminTaskStatusFilter } from "@/lib/adminTaskStatusFilter";
import { formatPeriodLabel, taskMatchesPeriod } from "@/lib/taskPeriod";
import { formatDepartmentOption, getDepartmentName } from "@/lib/departmentDisplay";
import { ATTENDANCE_FORMULA_DESCRIPTION, ATTENDANCE_UNMAPPED_DESCRIPTION, attendancePeriodLabel, buildAdminAttendanceView, buildAttendanceSummaryCsv, buildAttendanceSummaryPrintHtml, normalizeAttendanceStaffName } from "@/lib/attendanceDisplay";
import { ADMIN_MENU_HIERARCHY } from "../../../shared/adminMenus";
import { getChecklistDisciplineStats, getJakartaDateTimeLocalInput } from "@shared/eventChecklistDiscipline";
import SacredGeometryBackground from "@/components/SacredGeometryBackground";
import { BrandLogo } from "@/components/BrandLogo";
import { RoomAvailabilitySearch } from "@/components/RoomAvailabilitySearch";
import AttendanceUploader from "@/components/AttendanceUploader";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  BellRing,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  TrendingUp,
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
  MessageSquare,
  Send,
  Package,
  Menu,
  MoreHorizontal,
  Search,
  AlertTriangle,
  ClipboardList,
  LayoutGrid,
  List,
  ChevronUp,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserRound,
  UsersRound,
  WalletCards,
  X,
  Cloud,
  Download,
  Printer,
} from "lucide-react";

const attendanceTrend: Array<{ label: string; value: number; present: string }> = [];
const staffPerformance: any[] = [];
const attendanceRows: any[] = [];
const leaveRequests: any[] = [];

const emptyAdminTaskForm: AdminTaskFormState = {
  title: "",
  description: "",
  staffId: "",
  staffName: "",
  subCategoryName: "",
  priority: "Sedang",
  dueDate: "",
  routineStartDate: "",
  routineEndDate: "",
  routineFrequency: "Mingguan",
  routineDetail: "Setiap Senin",
  isRoutine: false,
  eventAt: "",
  checklistItems: [],
};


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
    "Tidak Hadir": "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50",
    "Perlu Diperhatikan": "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-50",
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
  const [activeNav, setActiveNav] = useState("Ringkasan");
  const staffTableScrollRef = useRef<HTMLDivElement>(null);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);
  const [showBookingReminder, setShowBookingReminder] = useState(false);
  const [bookingQueueFilter, setBookingQueueFilter] = useState<RoomBookingQueue>("Perlu tindakan");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("Semua status");
  const [bookingRoomFilter, setBookingRoomFilter] = useState("");
  const [bookingDateFilter, setBookingDateFilter] = useState("");
  const [bookingSort, setBookingSort] = useState<RoomBookingSort>("Terbaru masuk");
  const [bookingDuplicateFilter, setBookingDuplicateFilter] = useState(false);
  const [showDuplicateCheck, setShowDuplicateCheck] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openNavGroups, setOpenNavGroups] = useState<Record<string, boolean>>({ Manajemen: true, Tugas: true, "Absensi & Kinerja": true, Operasional: true });
  const isOwner = Boolean(user && (user.email === "erwin.andrew87@gmail.com" || user.openId === "Uv387dGjt2qD8ZUcMZfLF5"));
  const navGroups = useMemo(() => [
    { label: "Utama", items: [{ label: "Ringkasan", icon: LayoutDashboard }] },
    { label: "Komunikasi", items: [{ label: "Chat", icon: MessageSquare }, { label: "Pengumuman", icon: BellRing }] },
    { label: "Manajemen", items: [{ label: "Kelola Karyawan", icon: UsersRound }, ...(isOwner ? [{ label: "Kelola Admin", icon: ShieldCheck }] : [])] },
    { label: "Tugas", items: [{ label: "Semua Tugas", icon: ClipboardList }, { label: "Buat Tugas", icon: ClipboardList }, { label: "Tugas Tertunda", icon: Clock3 }, { label: "Kategori & Subkategori", icon: List }] },
    { label: "Absensi & Kinerja", items: [{ label: "Upload Absensi (CSV/XLS)", icon: FileSpreadsheet }, { label: "Absensi Detail", icon: Clock3 }, { label: "Kinerja Staff", icon: BarChart3 }, { label: "Persetujuan Cuti", icon: FileCheck2 }] },
    { label: "Operasional", items: [{ label: "Inventaris", icon: Package }, { label: "Pengajuan Barang", icon: FileText }, { label: "Pemesanan Ruangan", icon: Building2 }, { label: "Kalender Bulanan", icon: CalendarDays }, { label: "Reminder H-1", icon: BellRing }, { label: "Kode Akses Telegram", icon: Sparkles }, { label: "Backup & Restore", icon: Cloud }] },
  ], [isOwner]);
  const [kinerjaStartDate, setKinerjaStartDate] = useState("2026-08-01");
  const [kinerjaEndDate, setKinerjaEndDate] = useState("2026-08-31");
  const [query, setQuery] = useState("");
  const [staffSearch, setStaffSearch] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState("Semua status");
  const [taskStaffFilter, setTaskStaffFilter] = useState("Semua karyawan");
  const [taskViewMode, setTaskViewMode] = useState<"grid" | "list">("list");
  const [taskKind, setTaskKind] = useState<"Sekali jalan" | "Rutin">("Sekali jalan");
  const [annualLeaveDraft, setAnnualLeaveDraft] = useState<Record<number, string>>({});
  useEffect(() => {
    if (activeNav !== "Kelola Karyawan") return;
    const frame = window.requestAnimationFrame(() => {
      if (staffTableScrollRef.current) staffTableScrollRef.current.scrollLeft = 0;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeNav]);
  const [taskReviewState, setTaskReviewState] = useState<Record<number, { accuracy: number; communication: number; creativity: number; notes: string }>>({});
  const reviewTaskMutation = trpc.tasks.reviewAndCompleteTask.useMutation({
    onSuccess: async () => {
      await Promise.all([tasksQuery.refetch(), utils.tasks.listTasks.invalidate(), analyticsQuery.refetch()]);
      setToastMsg("Tugas diselesaikan dan penilaian KPI tersimpan.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err: any) => {
      setToastMsg("Gagal menyimpan review tugas: " + err.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });
  const [requestStates, setRequestStates] = useState<Record<number, string>>({});
  const [leaveNoteDraft, setLeaveNoteDraft] = useState<Record<number, string>>({});
  const [itemNoteDraft, setItemNoteDraft] = useState<Record<number, string>>({});
  const [toastNotificationMsg, setToastMsg] = useState("");
  const [adminChatTab, setAdminChatTab] = useState<"general" | "private">("general");
  const [adminChatRecipientId, setAdminChatRecipientId] = useState("");
  const [adminChatInput, setAdminChatInput] = useState("");
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [demoStaffList, setDemoStaffList] = useState<any[]>([]);
  const [backupSpreadsheetId, setBackupSpreadsheetId] = useState("");
  const [backupLastRun, setBackupLastRun] = useState<{
    generatedAt: string;
    rowCount: number;
    destinations: Array<{ kind: "sheet"; name: string; url: string; serviceAccountEmail: string }>;
    warnings?: string[];
  } | null>(null);
  const [calendarStaffFilter, setCalendarStaffFilter] = useState("Semua");
  const [calendarStatusFilter, setCalendarStatusFilter] = useState("Semua");
  const [selectedStaffDetail, setSelectedStaffDetail] = useState<string | null>(null);
  const utils = trpc.useUtils();
  const backupToGoogleMutation = trpc.backup.backupToGoogle.useMutation({
    onMutate: () => {
      toast.loading("Backup sedang diproses…", {
        id: "manual-backup",
        description: "Data sedang disiapkan dan ditambahkan ke Google Sheets.",
      });
    },
    onSuccess: (result) => {
      setBackupLastRun(result);
      toast.dismiss("manual-backup");
      toast.success("Backup berhasil disimpan ke Google Sheets", {
        description: `${result.rowCount} baris data berhasil ditambahkan sebagai sheet baru.`,
      });
      setToastMsg(`Backup berhasil: ${result.rowCount} baris data diproses.`);
      window.setTimeout(() => setToastMsg(""), 5000);
    },
    onError: (error) => {
      toast.dismiss("manual-backup");
      toast.error("Backup gagal", { description: error.message });
      setToastMsg("Backup gagal: " + error.message);
      window.setTimeout(() => setToastMsg(""), 5000);
    },
  });
  const handleAdminLogout = async () => {
    try {
      await logout();
      window.location.replace("/");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Logout gagal. Silakan coba lagi.");
    }
  };

  const openKinerjaPrintPreview = (html: string, popupDescription: string) => {
    if (!html.trim() || !html.includes("<body")) {
      toast.error("Data laporan belum tersedia", { description: "Laporan tidak dapat dibuat karena isi HTML kosong." });
      return false;
    }
    const blobUrl = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    const printWindow = window.open(blobUrl, "_blank");
    if (!printWindow) {
      URL.revokeObjectURL(blobUrl);
      toast.error("Popup diblokir browser", { description: popupDescription });
      return false;
    }
    let printed = false;
    const printWhenReady = () => {
      if (printed || printWindow.closed) return;
      printed = true;
      printWindow.focus();
      window.setTimeout(() => {
        if (!printWindow.closed) printWindow.print();
        URL.revokeObjectURL(blobUrl);
      }, 350);
    };
    printWindow.addEventListener("load", printWhenReady, { once: true });
    window.setTimeout(printWhenReady, 1200);
    return true;
  };

  const handleExportFullReportPDF = () => {
    const opened = openKinerjaPrintPreview(
      buildKinerjaStaffPrintHtml(kinerjaReportRows, kinerjaPeriodLabel, new Date().toLocaleString("id-ID"), kinerjaTasksByStaff),
      "Izinkan popup untuk mencetak laporan seluruh staff.",
    );
    if (opened) {
      toast.success("Laporan seluruh staff siap dicetak", {
        description: `${kinerjaReportRows.length} staff dimuat dalam dashboard KPI. Pilih Save as PDF pada dialog cetak.`,
      });
    }
  };
  // Default attendance follows the latest dataset; never send stale calendar presets.
  const analyticsQuery = trpc.attendance.getAdminAnalytics.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const kinerjaPeriodValid = Boolean(kinerjaStartDate && kinerjaEndDate && kinerjaStartDate <= kinerjaEndDate);
  const kinerjaPeriodInput = useMemo(() => ({ startDate: kinerjaStartDate, endDate: kinerjaEndDate }), [kinerjaStartDate, kinerjaEndDate]);
  const kinerjaAnalyticsQuery = trpc.attendance.getAdminAnalytics.useQuery(kinerjaPeriodInput, {
    enabled: isLiveAdmin && activeNav === "Kinerja Staff" && kinerjaPeriodValid,
    retry: false,
  });
  const leaveQuery = trpc.attendance.getLeaveRequests.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const itemRequestsQuery = trpc.attendance.getItemRequests.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const roomBookingsQuery = trpc.roomBooking.listBookings.useQuery(undefined, { enabled: isLiveAdmin, retry: false, refetchOnMount: "always", refetchOnWindowFocus: true });
  const roomCatalogsQuery = trpc.roomBooking.listCatalogs.useQuery();
  const telegramCodesQuery = trpc.telegramCodes.list.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const createTelegramCodeMutation = trpc.telegramCodes.create.useMutation({
    onSuccess: () => {
      telegramCodesQuery.refetch();
      setToastMsg("Kode akses Telegram berhasil dibuat.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err: any) => {
      setToastMsg("Gagal membuat kode: " + err.message);
      window.setTimeout(() => setToastMsg(""), 3000);
    }
  });
  const toggleTelegramCodeMutation = trpc.telegramCodes.toggle.useMutation({
    onSuccess: () => {
      telegramCodesQuery.refetch();
      setToastMsg("Status kode akses diperbarui.");
      window.setTimeout(() => setToastMsg(""), 3000);
    }
  });
  const deleteTelegramCodeMutation = trpc.telegramCodes.delete.useMutation({
    onSuccess: () => {
      telegramCodesQuery.refetch();
      setToastMsg("Kode akses dihapus.");
      window.setTimeout(() => setToastMsg(""), 3000);
    }
  });
  const [demoTelegramCodes, setDemoTelegramCodes] = useState<Array<{ id: number; code: string; description: string; isActive: boolean; createdAt: string }>>([]);
  const [roomFormOpen, setRoomFormOpen] = useState(false);
  const [roomCatalogOpen, setRoomCatalogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<any>(null);
  const [selectedInvHistoryItem, setSelectedInvHistoryItem] = useState<any>(null);
  const [newInvNoteText, setNewInvNoteText] = useState("");
  const inventoryHistoryQuery = trpc.attendance.listInventoryHistory.useQuery(
    { inventoryId: selectedInvHistoryItem?.id ?? 0 },
    { enabled: Boolean(selectedInvHistoryItem && isLiveAdmin) }
  );
  const addInventoryHistoryMutation = trpc.attendance.addInventoryHistory.useMutation({
    onSuccess: () => {
      inventoryHistoryQuery.refetch();
      setNewInvNoteText("");
      setToastMsg("Catatan riwayat/perbaikan berhasil ditambahkan.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err: any) => {
      setToastMsg("Gagal menambah catatan: " + err.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });
  const [editingBooking, setEditingBooking] = useState<any>(null);
  const [bookingEditForm, setBookingEditForm] = useState({
    roomReplacements: [] as Array<{ originalRoomId: number; originalRoomName: string; branch: string; newRoomId: number }>,
    eventDate: "",
    startTime: "",
    endTime: "",
    adminNotes: "",
  });
  const [demoRoomCatalog, setDemoRoomCatalog] = useState<any[]>([]);
  const [roomForm, setRoomForm] = useState<{ roomName: string; branch: "Puri" | "HOB" | "LOT"; capacity: string; description: string }>({ roomName: "", branch: "Puri", capacity: "", description: "" });
  const resetRoomForm = () => {
    setRoomForm({ roomName: "", branch: "Puri", capacity: "", description: "" });
    setEditingRoom(null);
    setRoomFormOpen(false);
  };
  const createRoomMutation = trpc.roomBooking.createCatalog.useMutation({
    onSuccess: async () => {
      await roomCatalogsQuery.refetch();
      resetRoomForm();
      setToastMsg("Ruangan berhasil ditambahkan.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (error) => {
      setToastMsg("Gagal menambah ruangan: " + error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });
  const updateRoomMutation = trpc.roomBooking.updateCatalog.useMutation({
    onSuccess: async () => {
      await roomCatalogsQuery.refetch();
      resetRoomForm();
      setToastMsg("Detail ruangan berhasil diperbarui.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (error) => {
      setToastMsg("Gagal memperbarui ruangan: " + error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });
  const deleteRoomMutation = trpc.roomBooking.deleteCatalog.useMutation({
    onSuccess: async () => {
      await roomCatalogsQuery.refetch();
      setToastMsg("Ruangan berhasil dihapus dari katalog.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (error) => {
      setToastMsg("Gagal menghapus ruangan: " + error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });
  const updateRoomBookingMutation = trpc.roomBooking.updateBookingStatus.useMutation({
    onSuccess: () => {
      utils.roomBooking.listBookings.invalidate();
      setToastMsg("Status peminjaman ruangan berhasil diperbarui.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err: any) => {
      setToastMsg("Gagal memperbarui status: " + err.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });
  const updateBookingScheduleMutation = trpc.roomBooking.updateBookingSchedule.useMutation({
    onSuccess: async () => {
      await utils.roomBooking.listBookings.invalidate();
      setEditingBooking(null);
      setToastMsg("Ruangan dan jadwal booking berhasil diperbarui.");
      window.setTimeout(() => setToastMsg(""), 3500);
    },
    onError: (err: any) => {
      setToastMsg("Gagal mengubah booking: " + err.message);
      window.setTimeout(() => setToastMsg(""), 5000);
    },
  });
  const deleteRoomBookingMutation = trpc.roomBooking.deleteBooking.useMutation({
    onSuccess: async () => {
      await utils.roomBooking.listBookings.invalidate();
      setToastMsg("Pemesanan ruangan berhasil dihapus oleh owner.");
      window.setTimeout(() => setToastMsg(""), 3500);
    },
    onError: (err: any) => {
      setToastMsg("Gagal menghapus pemesanan: " + err.message);
      window.setTimeout(() => setToastMsg(""), 5000);
    },
  });

  const updateLeaveMutation = trpc.attendance.updateLeaveStatus.useMutation({
    onSuccess: async (_, variables) => {
      await utils.attendance.getLeaveRequests.invalidate();
      setRequestStates((current) => ({ ...current, [variables.requestId]: variables.status === "approved" ? "Disetujui" : "Ditolak" }));
      setToastMsg(variables.status === "approved" ? "Pengajuan cuti disetujui." : "Pengajuan cuti ditolak.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (error) => {
      setToastMsg(error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });

  const updateItemMutation = trpc.attendance.updateItemRequestStatus.useMutation({
    onSuccess: async (_, variables) => {
      await utils.attendance.getItemRequests.invalidate();
      setRequestStates((current) => ({ ...current, [variables.requestId + 10000]: "Disetujui" }));
      setToastMsg(variables.status === "approved" ? "Pengajuan barang disetujui." : "Pengajuan barang ditolak.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (error) => {
      setToastMsg(error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });

  const deleteLeaveMutation = trpc.attendance.deleteLeaveRequest.useMutation({
    onSuccess: async () => {
      await utils.attendance.getLeaveRequests.invalidate();
      setToastMsg("Pengajuan cuti berhasil dihapus.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (error) => {
      setToastMsg("Gagal menghapus cuti: " + error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });

  const deleteItemMutation = trpc.attendance.deleteItemRequest.useMutation({
    onSuccess: async () => {
      await utils.attendance.getItemRequests.invalidate();
      setToastMsg("Pengajuan barang berhasil dihapus.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (error) => {
      setToastMsg("Gagal menghapus barang: " + error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });

  const adminsQuery = trpc.attendance.listAdmins.useQuery(undefined, { enabled: isLiveAdmin && isOwner });
  const staffProfilesQuery = trpc.attendance.listStaffProfiles.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const adminChatQuery = trpc.tasks.listChatMessages.useQuery(
    { isGeneral: adminChatTab === "general" ? 1 : 0, receiverId: adminChatTab === "private" ? adminChatRecipientId : undefined },
    { enabled: isLiveAdmin && (adminChatTab === "general" || Boolean(adminChatRecipientId)), refetchInterval: 3000, retry: false },
  );
  const adminSendChatMutation = trpc.tasks.sendChatMessage.useMutation({
    onSuccess: async () => {
      setAdminChatInput("");
      await utils.tasks.listChatMessages.invalidate();
    },
    onError: (error) => toast.error("Pesan gagal dikirim: " + error.message),
  });
  const tasksQuery = trpc.tasks.listTasks.useQuery(undefined, { enabled: isLiveAdmin, retry: false, refetchOnWindowFocus: true, refetchOnReconnect: true });
  const taskCategoriesQuery = trpc.tasks.listCategories.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const departmentsQuery = trpc.tasks.listDepartments.useQuery(undefined, { enabled: isLiveAdmin, retry: false });
  const [categoryNameInput, setCategoryNameInput] = useState("");
  const [subCategoryNameInput, setSubCategoryNameInput] = useState("");
  const [departmentNameInput, setDepartmentNameInput] = useState("");
  const [subCategoryParent, setSubCategoryParent] = useState("");
  const [selectedTaskAdminCategory, setSelectedTaskAdminCategory] = useState("");
  const [selectedTaskAdminSubCategory, setSelectedTaskAdminSubCategory] = useState("");
  const addMainCategoryMutation = trpc.tasks.addMainCategory.useMutation({
    onSuccess: async () => { setCategoryNameInput(""); await utils.tasks.listCategories.invalidate(); setToastMsg("Kategori utama berhasil ditambahkan."); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (error) => { setToastMsg(error.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });
  const addSubCategoryMutation = trpc.tasks.addSubCategory.useMutation({
    onSuccess: async () => { setSubCategoryNameInput(""); await utils.tasks.listCategories.invalidate(); setToastMsg("Sub kategori berhasil ditambahkan."); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (error) => { setToastMsg(error.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });
  const deleteTaskCategoryMutation = trpc.tasks.deleteCategory.useMutation({
    onSuccess: async () => { await utils.tasks.listCategories.invalidate(); setToastMsg("Kategori berhasil dihapus."); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (error) => { setToastMsg(error.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });
  const addDepartmentMutation = trpc.tasks.addDepartment.useMutation({
    onSuccess: async () => { setDepartmentNameInput(""); await utils.tasks.listDepartments.invalidate(); setToastMsg("Bagian berhasil ditambahkan."); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (error) => { setToastMsg(error.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });
  const deleteDepartmentMutation = trpc.tasks.deleteDepartment.useMutation({
    onSuccess: async () => { await utils.tasks.listDepartments.invalidate(); await utils.attendance.listStaffProfiles.invalidate(); await utils.tasks.listTasks.invalidate(); setToastMsg("Bagian berhasil dihapus."); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (error) => { setToastMsg(error.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });
  const deleteTaskMutation = trpc.tasks.deleteTask.useMutation({
    onSuccess: async (_result, variables) => {
      utils.tasks.listTasks.setData(undefined, (current) => current?.filter((task) => task.id !== variables.id));
      await utils.tasks.listTasks.invalidate();
      setToastMsg("Tugas berhasil dihapus.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (error) => {
      setToastMsg(error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });

  const resetAllTasksMutation = trpc.tasks.resetAllTasksToPending.useMutation({
    onSuccess: async () => {
      await utils.tasks.listTasks.invalidate();
      setToastMsg("Semua tugas berhasil di-reset ke Belum Mulai dan nilai KPI di-reset ke 0%.");
      window.setTimeout(() => setToastMsg(""), 4000);
    },
    onError: (error) => {
      setToastMsg(error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });

  const updateTaskDeadlineMutation = trpc.tasks.updateTaskDeadline.useMutation({
    onSuccess: async () => {
      await utils.tasks.listTasks.invalidate();
      setToastMsg("Deadline tugas berhasil diperbarui.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (error) => {
      setToastMsg(error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });

  const announcementsQuery = trpc.announcements.list.useQuery(undefined, { enabled: isLiveAdmin });
  const createAnnouncementMutation = trpc.announcements.create.useMutation({
    onSuccess: async () => {
      await utils.announcements.list.invalidate();
      setToastMsg("Pengumuman berhasil diterbitkan ke Portal Staff.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (error) => {
      setToastMsg(error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });
  const deleteAnnouncementMutation = trpc.announcements.delete.useMutation({
    onSuccess: async () => {
      await utils.announcements.list.invalidate();
      setToastMsg("Pengumuman berhasil dihapus.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (error) => {
      setToastMsg(error.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });

  const adminAssignTaskMutation = trpc.tasks.adminAssignTask.useMutation({
    onSuccess: async () => {
      await utils.tasks.listTasks.invalidate();
      setTaskForm(emptyAdminTaskForm);
      setSelectedTaskAdminCategory("");
      setSelectedTaskAdminSubCategory("");
      setToastMsg("Tugas berhasil disimpan dan dikirim kepada karyawan.");
      window.setTimeout(() => setToastMsg(""), 3500);
      setActiveNav("Semua Tugas");
    },
    onError: (error) => {
      setToastMsg("Tugas gagal disimpan: " + error.message);
      window.setTimeout(() => setToastMsg(""), 4500);
    },
  });


  const [taskForm, setTaskForm] = useState<AdminTaskFormState>(emptyAdminTaskForm);
  const [invBranchFilter, setInvBranchFilter] = useState("Semua");
  const [invRoomFilter, setInvRoomFilter] = useState("");
  const [invSearchQuery, setInvSearchQuery] = useState("");
  const [showAddInvModal, setShowAddInvModal] = useState(false);
  const [editingInv, setEditingInv] = useState<any>(null);
  const [demoInventory, setDemoInventory] = useState<any[]>([]);

  const inventoryQuery = trpc.attendance.listInventory.useQuery({ branch: invBranchFilter, room: invRoomFilter, searchQuery: invSearchQuery }, { enabled: isLiveAdmin });
  const addInventoryMutation = trpc.attendance.addInventory.useMutation({
    onSuccess: () => {
      inventoryQuery.refetch();
      setShowAddInvModal(false);
      setToastMsg("Barang inventaris berhasil ditambahkan dengan kode otomatis.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err) => setToastMsg("Gagal menambah barang: " + err.message),
  });
  const updateInventoryMutation = trpc.attendance.updateInventory.useMutation({
    onSuccess: () => {
      inventoryQuery.refetch();
      setEditingInv(null);
      setToastMsg("Barang inventaris berhasil diperbarui.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err) => setToastMsg("Gagal memperbarui barang: " + err.message),
  });
  const deleteInventoryMutation = trpc.attendance.deleteInventory.useMutation({
    onSuccess: () => {
      inventoryQuery.refetch();
      setToastMsg("Barang inventaris berhasil dihapus.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err) => setToastMsg("Gagal menghapus barang: " + err.message),
  });
  const addAdminMutation = trpc.attendance.addAdminEmail.useMutation({
    onSuccess: () => {
      adminsQuery.refetch();
      setToastMsg("Email admin berhasil ditambahkan.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err: any) => {
      setToastMsg("Gagal menambah admin: " + err.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    }
  });
  const removeAdminMutation = trpc.attendance.removeAdminEmail.useMutation({
    onSuccess: () => {
      adminsQuery.refetch();
      setToastMsg("Akses admin berhasil dicabut.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err: any) => {
      setToastMsg("Gagal mencabut akses: " + err.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    }
  });
  const updateAdminPermissionsMutation = trpc.attendance.updateAdminPermissions.useMutation({
    onSuccess: () => {
      adminsQuery.refetch();
      setToastMsg("Izin menu admin diperbarui.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err: any) => {
      setToastMsg("Gagal memperbarui izin: " + err.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    }
  });
  const updateAdminSuperAdminMutation = trpc.attendance.updateAdminSuperAdmin.useMutation({
    onSuccess: () => {
      adminsQuery.refetch();
      setToastMsg("Status Super Admin diperbarui.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err: any) => {
      setToastMsg("Gagal memperbarui Super Admin: " + err.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    },
  });
  const updateAdminDepartmentsMutation = trpc.attendance.updateAdminDepartments.useMutation({
    onSuccess: () => {
      adminsQuery.refetch();
      setToastMsg("Lingkup Bagian admin diperbarui.");
      window.setTimeout(() => setToastMsg(""), 3000);
    },
    onError: (err: any) => {
      setToastMsg("Gagal memperbarui Bagian admin: " + err.message);
      window.setTimeout(() => setToastMsg(""), 4000);
    }
  });
  const addStaffMutation = trpc.attendance.addStaff.useMutation({
    onSuccess: async (result) => { await staffProfilesQuery.refetch(); setShowAddStaffModal(false); setToastMsg(result.message); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (err: any) => { setToastMsg("Gagal menambah karyawan: " + err.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });
  const updateStaffMutation = trpc.attendance.updateStaffDetails.useMutation({
    onSuccess: async (result) => { await staffProfilesQuery.refetch(); setShowEditModal(false); setEditingStaff(null); setToastMsg(result.message); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (err: any) => { setToastMsg("Gagal memperbarui karyawan: " + err.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });
  const deleteStaffMutation = trpc.attendance.deleteStaff.useMutation({
    onSuccess: async (result) => { await staffProfilesQuery.refetch(); setToastMsg(result.message); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (err: any) => { setToastMsg("Gagal menghapus karyawan: " + err.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });
  const inventoryAccessMutation = trpc.attendance.setInventoryAccess.useMutation({
    onSuccess: async () => { await staffProfilesQuery.refetch(); setToastMsg("Akses inventaris karyawan diperbarui."); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (err: any) => { setToastMsg("Gagal memperbarui akses inventaris: " + err.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });
  const annualLeaveMutation = trpc.attendance.setAnnualLeaveBalance.useMutation({
    onSuccess: async () => { await staffProfilesQuery.refetch(); setToastMsg("Saldo cuti tahunan diperbarui."); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (err: any) => { setToastMsg("Gagal memperbarui saldo cuti: " + err.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });

  const delayTaskMutation = trpc.tasks.setTaskDelayed.useMutation({
    onSuccess: async () => { await tasksQuery.refetch(); setToastMsg("Tugas dikembalikan kepada staff dengan estimasi baru."); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (err: any) => { setToastMsg("Gagal mengembalikan tugas: " + err.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });
  const returnForRevisionMutation = trpc.tasks.returnTaskForRevision.useMutation({
    onSuccess: async (res) => { await Promise.all([tasksQuery.refetch(), utils.tasks.listTasks.invalidate(), analyticsQuery.refetch()]); setToastMsg(res.message); window.setTimeout(() => setToastMsg(""), 3000); },
    onError: (err: any) => { setToastMsg("Gagal mengembalikan tugas untuk revisi: " + err.message); window.setTimeout(() => setToastMsg(""), 4000); },
  });
  const visibleStaffProfiles = useMemo(() => filterRealStaffRecords(staffProfilesQuery.data ?? []), [staffProfilesQuery.data]);
  const attendanceView = useMemo(() => buildAdminAttendanceView(visibleStaffProfiles, analyticsQuery.data), [visibleStaffProfiles, analyticsQuery.data]);
  const liveStaff = attendanceView.staff;
  const activeStaff = liveStaff;
  const kinerjaAttendanceView = useMemo(() => buildAdminAttendanceView(visibleStaffProfiles, kinerjaAnalyticsQuery.data, kinerjaPeriodInput), [visibleStaffProfiles, kinerjaAnalyticsQuery.data, kinerjaPeriodInput]);
  const displayedPeriod = attendancePeriodLabel(attendanceView.period);
  const handleExportAttendance = () => {
    const url = URL.createObjectURL(new Blob([`﻿${buildAttendanceSummaryCsv(liveStaff, displayedPeriod)}`], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `Absensi_${attendanceView.period.startDate}_${attendanceView.period.endDate}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const handlePrintAttendance = () => openKinerjaPrintPreview(buildAttendanceSummaryPrintHtml(liveStaff, displayedPeriod, new Date().toLocaleString("id-ID")), "Izinkan popup untuk mencetak ringkasan absensi.");

  const filteredStaffProfiles = useMemo(() => visibleStaffProfiles.filter((staff: any) => `${staff.personName ?? staff.name} ${staff.divisi ?? ""} ${staff.jabatan ?? ""} ${staff.accessCode ?? ""}`.toLowerCase().includes(staffSearch.toLowerCase())), [visibleStaffProfiles, staffSearch]);
  const liveTasks = tasksQuery.data ?? [];
  const liveTasksForStaffViews = useMemo(() => filterAdminTaskReport(liveTasks), [liveTasks]);
  const adminChatStaff = visibleStaffProfiles;
  const sendAdminChatMessage = () => {
    const message = adminChatInput.trim();
    if (!message) return;
    if (adminChatTab === "private" && !adminChatRecipientId) {
      toast.error("Pilih rekan staff terlebih dahulu.");
      return;
    }
    adminSendChatMutation.mutate({
      message,
      isGeneral: adminChatTab === "general" ? 1 : 0,
      receiverId: adminChatTab === "private" ? adminChatRecipientId : undefined,
    });
  };
  const activeTasksForWork = useMemo(() => liveTasksForStaffViews.filter((task: any) => !isTaskKpiFinalized(task)), [liveTasksForStaffViews]);
  // Admin's task report must include the full authorized history; only Staff's active-work list hides finalized tasks.
  const taskStaffOptions = useMemo(() => Array.from(new Set(visibleStaffProfiles.map((staff: any) => String(staff.personName ?? staff.name ?? "").trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, "id")), [visibleStaffProfiles]);
  useEffect(() => {
    if (taskStaffFilter !== "Semua karyawan" && !taskStaffOptions.includes(taskStaffFilter)) {
      setTaskStaffFilter("Semua karyawan");
    }
  }, [taskStaffFilter, taskStaffOptions]);
  const filteredTasks = useMemo(() => liveTasksForStaffViews.filter((task) => matchesAdminTaskStatusFilter(task, taskStatusFilter) && (taskStaffFilter === "Semua karyawan" || taskMatchesOfficialStaff(task, taskStaffFilter, visibleStaffProfiles))), [liveTasksForStaffViews, taskStatusFilter, taskStaffFilter, visibleStaffProfiles]);
  const reviewedTasks = useMemo(() => liveTasksForStaffViews.filter(isAdminReviewedTask), [liveTasksForStaffViews]);
  const averageKpi = useMemo(() => {
    const scores = reviewedTasks.map((task: any) => Number.parseFloat(String(task.kpiScore).split("/")[0])).filter((score) => Number.isFinite(score));
    return scores.length ? (scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1) : "—";
  }, [reviewedTasks]);
  const averageReviewedMetricPercent = (field: "kpiResponsivenessScore" | "kpiQualityScore") => reviewedMetricPercent(reviewedTasks, field);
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
  const activeRequests = liveRequests;
  
  const demoItemRequests: any[] = [];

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

  const activeItemRequests = liveItemRequests;
  const pendingLeaveCount = liveRequests.filter((request) => request.backendStatus === "pending").length;
  const pendingItemCount = activeItemRequests.filter((request) => request.backendStatus === "pending").length;
  const pendingReviewCount = liveTasksForStaffViews.filter((task) => task.status === "Submit Done").length;
  const pendingCount = pendingLeaveCount;
  const filteredStaff = useMemo(() => activeStaff.filter((staff) => `${staff.name} ${staff.role}`.toLowerCase().includes(query.toLowerCase())), [activeStaff, query]);
  const liveAverage = liveStaff.length ? Math.round(liveStaff.reduce((sum, staff) => sum + staff.attendanceRate, 0) / liveStaff.length) : 0;
  const displayTrend = liveStaff.length ? [{ label: "Periode", value: liveAverage, present: `${liveStaff.reduce((sum, staff) => sum + staff.presentDays, 0)} hari hadir` }] : [];
  const attendanceRowsForView = useMemo(() => liveStaff.flatMap(staff => staff.records.map(record => ({
    date: record.date,
    staff: staff.name,
    in: record.checkIn,
    out: record.checkOut,
    status: staff.attendanceMatched ? record.status : "Belum terpetakan",
  }))), [liveStaff]);
  const kinerjaPeriodLabel = formatPeriodLabel(kinerjaStartDate, kinerjaEndDate);
  const kinerjaPeriodTasks = useMemo(() => {
    if (!kinerjaPeriodValid) return [];
    return liveTasksForStaffViews.filter((task: any) => taskMatchesPeriod(task, kinerjaStartDate, kinerjaEndDate));
  }, [liveTasksForStaffViews, kinerjaPeriodValid, kinerjaStartDate, kinerjaEndDate]);
  const kinerjaStaff = useMemo(() => kinerjaAttendanceView.staff.filter((staff) => `${staff.name} ${staff.role}`.toLowerCase().includes(query.toLowerCase())), [kinerjaAttendanceView.staff, query]);
  const kinerjaReportRows = useMemo<KinerjaStaffReportRow[]>(() => {
    const averageMetricPercent = (tasks: any[], field: string) => {
      const values = tasks.map((task) => Number(task[field])).filter((score) => Number.isFinite(score) && score >= 0 && score <= 5);
      return values.length ? Math.round((values.reduce((sum, score) => sum + score, 0) / values.length) / 5 * 100) : null;
    };
    return kinerjaStaff.map((staff) => {
      const staffTasks = kinerjaPeriodTasks.filter((task: any) => {
        const assignee = String(task.staffName ?? task.assignedStaffName ?? task.assignee ?? "").trim().toLowerCase();
        const name = staff.name.trim().toLowerCase();
        return assignee === name || assignee.includes(name) || name.includes(assignee);
      });
      const reviewed = staffTasks.filter((task: any) => !task.isDelayedForOther && task.status !== "Tertunda" && isAdminReviewedTask(task));
      const completedTasks = staffTasks.filter((task: any) => task.status === "Selesai");
      const checklistDiscipline = getChecklistDisciplineStats(staffTasks, { startDate: kinerjaStartDate, endDate: kinerjaEndDate });
      const kpiValues = reviewed.map((task: any) => Number(String(task.kpiScore).split("/")[0])).filter((score) => Number.isFinite(score) && score >= 0 && score <= 5);
      const kpiPercent = kpiValues.length ? Math.round((kpiValues.reduce((sum, score) => sum + score, 0) / kpiValues.length) / 5 * 100) : null;
      const status = kpiPercent === null ? "Belum Dinilai" : kpiPercent >= 80 ? "Baik" : kpiPercent >= 60 ? "Perlu Dipantau" : "Perlu Tindak Lanjut";
      return {
        name: staff.name,
        role: staff.role,
        attendance: staff.attendance,
        presentDays: staff.presentDays,
        lateDays: staff.lateDays,
        totalDays: staff.totalDays,
        onTimeDays: staff.onTimeDays,
        absentDays: staff.absentDays,
        incompleteDays: staff.incompleteDays,
        attendanceRate: staff.attendanceRate,
        disciplineRate: staff.disciplineRate,
        attendancePercent: staff.attendancePercent,
        datasetAvailable: staff.datasetAvailable,
        attendanceMatched: staff.attendanceMatched,
        completedTasks: completedTasks.length,
        totalTasks: staffTasks.length,
        reviewedTasks: reviewed.length,
        kpiPercent,
        timelinessPercent: averageMetricPercent(reviewed, "kpiTimelinessScore"),
        qualityPercent: averageMetricPercent(reviewed, "kpiQualityScore"),
        responsivenessPercent: averageMetricPercent(reviewed, "kpiResponsivenessScore"),
        documentationPercent: averageMetricPercent(reviewed, "kpiDocumentationScore"),
        communicationPercent: averageMetricPercent(reviewed, "kpiCommunicationScore"),
        creativityPercent: averageMetricPercent(reviewed, "kpiCreativityScore"),
        checklistDisciplinePercent: checklistDiscipline.percent,
        checklistDisciplineTimely: checklistDiscipline.timely,
        checklistDisciplineTotal: checklistDiscipline.total,
        status,
      };
    });
  }, [kinerjaStaff, kinerjaPeriodTasks, kinerjaStartDate, kinerjaEndDate]);
  const checklistDisciplineAlerts = useMemo(
    () => kinerjaReportRows.filter((row) => row.checklistDisciplinePercent !== null && row.checklistDisciplinePercent < 50),
    [kinerjaReportRows],
  );
  const kinerjaTaskReportItems = (tasks: any[]): KinerjaStaffTaskReportItem[] => tasks.map((task: any) => ({
    title: String(task.title ?? task.name ?? "Tugas tanpa judul"),
    status: String(task.status ?? "Belum Dinilai"),
    dueDate: task.dueDate ?? task.deadline ?? null,
    completedAt: task.completedAt ?? task.finishedAt ?? null,
    kpiScore: task.kpiScore ?? null,
    reviewNotes: task.reviewNotes ?? task.adminReviewNotes ?? task.notes ?? null,
    revisionCount: task.revisionCount ?? task.returnCount ?? 0,
    isDelayedForOther: task.isDelayedForOther ?? false,
  }));
  const kinerjaTasksByStaff = useMemo<Record<string, KinerjaStaffTaskReportItem[]>>(() => Object.fromEntries(kinerjaReportRows.map((row) => {
    const name = row.name.trim().toLowerCase();
    return [row.name, kinerjaTaskReportItems(kinerjaPeriodTasks.filter((task: any) => {
      const assignee = String(task.staffName ?? task.assignedStaffName ?? task.assignee ?? "").trim().toLowerCase();
      return assignee === name || assignee.includes(name) || name.includes(assignee);
    }))];
  })), [kinerjaReportRows, kinerjaPeriodTasks]);
  const handleExportKinerjaStaff = () => {
    if (!kinerjaPeriodValid) {
      toast.error("Periode Kinerja tidak valid", { description: "Tanggal mulai harus sama dengan atau lebih awal dari tanggal akhir." });
      return;
    }
    const blob = new Blob([`\ufeff${buildKinerjaStaffCsv(kinerjaReportRows, kinerjaPeriodLabel)}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `Kinerja_Staff_${kinerjaPeriodLabel.replace(/[^0-9A-Za-z]+/g, "-")}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Export Kinerja Staff berhasil", { description: `${kinerjaReportRows.length} staff masuk dalam laporan.` });
  };
  const handlePrintKinerjaStaff = () => {
    openKinerjaPrintPreview(
      buildKinerjaStaffPrintHtml(kinerjaReportRows, kinerjaPeriodLabel, new Date().toLocaleString("id-ID"), kinerjaTasksByStaff),
      "Izinkan popup untuk mencetak laporan Kinerja Staff.",
    );
  };
  const handlePrintIndividualKinerjaStaff = (row: KinerjaStaffReportRow) => {
    if (!kinerjaPeriodValid) {
      toast.error("Periode Kinerja tidak valid", { description: "Tanggal mulai harus sama dengan atau lebih awal dari tanggal akhir." });
      return;
    }
    const staffTasks: KinerjaStaffTaskReportItem[] = kinerjaPeriodTasks.filter((task: any) => {
      const assignee = String(task.staffName ?? task.assignedStaffName ?? task.assignee ?? "").trim().toLowerCase();
      const name = row.name.trim().toLowerCase();
      return assignee === name || assignee.includes(name) || name.includes(assignee);
    }).map((task: any) => kinerjaTaskReportItems([task])[0]);
    openKinerjaPrintPreview(
      buildIndividualKinerjaStaffPrintHtml(row, staffTasks, kinerjaPeriodLabel, new Date().toLocaleString("id-ID")),
      "Izinkan popup untuk mencetak laporan KPI staff.",
    );
  };

  const roomBookingRecords = roomBookingsQuery.data ?? [];
  const duplicateRoomBookingIds = useMemo(() => getDuplicateRoomBookingIds(roomBookingRecords as any[]), [roomBookingRecords]);
  const roomBookingConflictGroups = useMemo(() => getRoomBookingConflictGroups(roomBookingRecords as any[]), [roomBookingRecords]);
  const roomBookingCounts = getRoomBookingQueueCounts(roomBookingRecords);
  const visibleRoomBookings = filterDuplicateRoomBookings(
    filterAndSortRoomBookings(roomBookingRecords, {
      queue: bookingQueueFilter,
      status: bookingStatusFilter,
      roomId: bookingRoomFilter,
      eventDate: bookingDateFilter,
      sort: bookingSort,
    }),
    bookingDuplicateFilter,
  );
  const updateRequest = (id: number, status: "Disetujui" | "Ditolak", note = "") => {
    if (isLiveAdmin) {
      updateLeaveMutation.mutate({ requestId: id, status: status === "Disetujui" ? "approved" : "rejected", adminNote: note || undefined });
      return;
    }
    setRequestStates((current) => ({ ...current, [id]: status }));
    setToastMsg(status === "Disetujui" ? "Pengajuan cuti disetujui." : "Pengajuan cuti ditolak.");
    window.setTimeout(() => setToastMsg(""), 3000);
  };

  if (authLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f8f4eb] p-6 text-sm text-slate-600">Memeriksa sesi Portal Admin...</div>;
  }

  if (!user) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f8f4eb] p-6"><Card className="w-full max-w-md border-amber-100 bg-white/95 shadow-xl"><CardHeader><CardTitle className="text-xl text-slate-950">Login Portal Admin</CardTitle><p className="text-sm text-slate-500">Gunakan email kerja yang sudah terdaftar sebagai Admin/HR untuk melihat pengajuan booking dan data produksi.</p></CardHeader><CardContent className="space-y-3"><Button type="button" onClick={() => startLogin()} className="w-full bg-[#17233d] text-white hover:bg-[#223252]">Masuk dengan email kerja</Button><Button type="button" variant="outline" onClick={() => window.location.replace("/")} className="w-full border-slate-200">Kembali ke halaman utama</Button></CardContent></Card></div>;
  }

  if (user.role !== "admin") {
    return <div className="flex min-h-screen items-center justify-center bg-[#f8f4eb] p-6"><Card className="w-full max-w-md border-rose-100 bg-white/95 shadow-xl"><CardHeader><CardTitle className="text-xl text-slate-950">Akses Admin diperlukan</CardTitle><p className="text-sm text-slate-500">Akun {user.email || user.name || "ini"} belum terdaftar sebagai Admin/HR, sehingga data booking tidak dapat ditampilkan.</p></CardHeader><CardContent className="space-y-3"><Button type="button" onClick={() => { void handleAdminLogout(); }} className="w-full bg-[#17233d] text-white hover:bg-[#223252]">Keluar dan gunakan akun lain</Button><Button type="button" variant="outline" onClick={() => window.location.replace("/")} className="w-full border-slate-200">Kembali ke halaman utama</Button></CardContent></Card></div>;
  }

  return (
    <div className="relative min-h-screen bg-[#f8f4eb] text-slate-900">
      <SacredGeometryBackground />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1800px] px-3 pt-4 sm:px-5 lg:px-6 lg:pt-6">
        <aside className={`fixed inset-y-10 left-0 z-40 w-72 overflow-y-auto border-r border-amber-100 bg-[#fffdf8]/95 px-5 py-6 shadow-xl backdrop-blur-md transition-transform lg:sticky lg:top-10 lg:flex lg:h-[calc(100vh-2.5rem)] lg:translate-x-0 lg:flex-col lg:shadow-none ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="mb-10 flex items-center gap-3 px-3"><SacredMark /><div><p className="text-[10px] uppercase tracking-[0.2em] text-amber-700">Precision Portal</p><p className="font-semibold text-slate-900">Admin / HR</p></div></div>
          <div className="mb-8 rounded-2xl bg-[#17233d] p-4 text-white"><div className="flex items-center gap-3"><Avatar className="h-11 w-11 border border-amber-200/70 bg-amber-100"><AvatarFallback className="bg-amber-100 text-sm font-semibold text-[#17233d]">{(user?.name || "Admin").split(" ").map(n => n[0]).join("").slice(0,2).toUpperCase()}</AvatarFallback></Avatar><div><p className="text-sm font-semibold">{user?.name || "Admin"}</p><p className="text-xs text-slate-300">{user?.email || "HR Administrator"}</p></div></div><div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-300"><span>Access level</span><span className="font-medium text-amber-200">Full access</span></div></div>
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Workspace</p>
          <nav className="space-y-4">
            {navGroups.map((group) => {
              const isExpandable = group.items.length > 1;
              const isOpen = openNavGroups[group.label] ?? true;
              return <div key={group.label}>
                {group.label !== "Utama" && <button type="button" onClick={() => isExpandable && setOpenNavGroups((current) => ({ ...current, [group.label]: !isOpen }))} className="mb-1 flex w-full items-center justify-between px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">{group.label}{isExpandable ? (isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />) : null}</button>}
                {(group.label === "Utama" || isOpen) && <div className="space-y-1">{group.items.map(({ label, icon: Icon }) => <button key={label} type="button" onClick={() => { setActiveNav(label); setMobileMenuOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${activeNav === label ? "bg-amber-50 font-semibold text-amber-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}><Icon className={`h-4 w-4 ${activeNav === label ? "text-amber-700" : "text-slate-400"}`} />{label}{label === "Persetujuan Cuti" && pendingCount > 0 && <span className="ml-auto rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white">{pendingCount}</span>}{label === "Pengajuan Barang" && activeItemRequests.filter((request) => request.backendStatus === "pending").length > 0 && <span className="ml-auto rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white">{activeItemRequests.filter((request) => request.backendStatus === "pending").length}</span>}{label === "Semua Tugas" && pendingReviewCount > 0 && <span className="ml-auto rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-semibold text-white">{pendingReviewCount}</span>}</button>)}</div>}
              </div>;
            })}
          </nav>
          <div className="mt-auto rounded-2xl border border-amber-100 bg-amber-50/60 p-4"><div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800"><ShieldCheck className="h-4 w-4 text-amber-700" />Data terkelola aman</div><p className="text-xs leading-5 text-slate-500">Perubahan persetujuan dan saldo cuti tercatat untuk audit HR.</p></div>
          <button type="button" onClick={() => { void handleAdminLogout(); }} disabled={authLoading} className="mt-5 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"><LogOut className="h-4 w-4" />{authLoading ? "Menyiapkan sesi..." : "Keluar dari portal"}</button>
        </aside>
        {mobileMenuOpen && <button type="button" aria-label="Tutup menu" onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 z-30 bg-slate-900/20 lg:hidden" />}

        <main className="min-w-0 flex-1 px-1 pb-8 sm:px-3 lg:px-5">
          <header className="flex items-center justify-between border-b border-amber-100/80 py-5 lg:py-7"><div className="flex min-w-0 items-center gap-3"><Button type="button" variant="outline" size="icon" onClick={() => setMobileMenuOpen(true)} className="border-amber-200 bg-white/70 lg:hidden"><Menu className="h-4 w-4" /></Button><div className="flex min-w-0 items-center gap-3"><div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-100 bg-white/80 p-1.5"><BrandLogo className="h-full w-full" /></div><div className="min-w-0 flex-1"><p className="break-words text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] text-amber-700 sm:text-xs sm:tracking-[0.14em]">Puri Intergen Church Work Force</p><h1 className="mt-1 whitespace-normal text-xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-2xl">Portal Admin & HR</h1></div></div></div><div className="flex shrink-0 items-center gap-3"><div className="hidden items-center gap-2 rounded-xl border border-amber-100 bg-white/70 px-3 py-2 text-xs text-slate-500 sm:flex"><Activity className={`h-3.5 w-3.5 ${isLiveAdmin ? "text-emerald-600" : "text-slate-400"}`} />{isLiveAdmin ? "Data live dari CSV terbaru" : "Belum ada sesi Admin aktif"}</div><Button type="button" variant="outline" onClick={() => { void handleAdminLogout(); }} disabled={authLoading} className="hidden border-amber-200 bg-white/70 text-slate-700 hover:bg-amber-50 sm:inline-flex"><LogOut className="mr-2 h-4 w-4" />{authLoading ? "Keluar..." : "Keluar"}</Button><Button type="button" variant="outline" size="icon" className="border-amber-200 bg-white/70"><MoreHorizontal className="h-4 w-4" /></Button><Avatar className="h-10 w-10 border border-amber-200 bg-amber-50"><AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">{user?.name ? user.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "AD"}</AvatarFallback></Avatar></div></header>

          {(authLoading || accessDenied || (isLiveAdmin && (analyticsQuery.isError || leaveQuery.isError))) && <div className={`rounded-2xl border px-4 py-3 text-sm ${authLoading ? "border-slate-200 bg-white/80 text-slate-600" : accessDenied || analyticsQuery.isError || leaveQuery.isError ? "border-rose-200 bg-rose-50 text-rose-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>{authLoading ? "Memeriksa akses admin…" : accessDenied ? "Akun ini tidak memiliki akses ke Portal Admin. Silakan gunakan akun Admin yang terdaftar." : `Data admin belum dapat dimuat: ${analyticsQuery.error?.message ?? leaveQuery.error?.message ?? "periksa konfigurasi dataset terbaru."}`}</div>}

          <section className="flex flex-col gap-4 py-7 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-sm font-medium text-amber-700">Ringkasan operasional</p><h2 className="text-2xl font-semibold tracking-tight text-slate-950">Selamat Pagi {user?.name ? user.name.split(" ")[0] : "Admin"}.</h2><p className="mt-1.5 text-sm text-slate-600">Semoga harimu menyenangkan. Terus layani Tuhan.</p><p className="mt-2 text-sm text-slate-500">Pantau kehadiran, cuti, dan tindak lanjut tim dalam satu layar.</p></div></section>

          {activeNav === "Ringkasan" && (() => {
            const rawTasks: any = tasksQuery.data ?? [];
            const staffList = taskStaffOptions;
            const filteredWorkloadTasks = rawTasks.filter((t: any) => {
              if (calendarStaffFilter !== "Semua" && !taskMatchesOfficialStaff(t, calendarStaffFilter, visibleStaffProfiles)) return false;
              if (calendarStatusFilter !== "Semua" && !matchesAdminTaskStatusFilter(t, calendarStatusFilter)) return false;
              return true;
            });

            const today = new Date();
            const year = today.getFullYear();
            const month = today.getMonth();
            const firstDayIndex = new Date(year, month, 1).getDay();
            const totalDays = new Date(year, month + 1, 0).getDate();
            const monthName = today.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

            const days = [];
            for (let i = 0; i < firstDayIndex; i++) {
              days.push(null);
            }
            for (let d = 1; d <= totalDays; d++) {
              const mm = String(month + 1).padStart(2, "0");
              const dd = String(d).padStart(2, "0");
              days.push(`${year}-${mm}-${dd}`);
            }

            const selectedDateTasks = selectedCalendarDate ? filteredWorkloadTasks.filter((t: any) => t.dueDate === selectedCalendarDate) : [];

            return (
              <div className="space-y-6">
                <section className="rounded-2xl border border-amber-200 bg-[#fff8e8] p-4 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                  <div className="mb-3 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-700" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Permintaan yang perlu ditindaklanjuti</p>
                      <p className="text-xs text-slate-500">Semua pengajuan staff muncul di sini sebelum data ringkasan lainnya.</p>
                    </div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    <button type="button" onClick={() => setActiveNav("Persetujuan Cuti")} className="flex items-center justify-between rounded-xl border border-white bg-white/80 p-3 text-left transition hover:border-amber-300 hover:bg-white">
                      <span><span className="block text-xs text-slate-500">Permintaan cuti</span><span className="mt-1 block text-xl font-semibold text-slate-950">{pendingLeaveCount}</span></span>
                      <FileCheck2 className="h-5 w-5 text-amber-700" />
                    </button>
                    <button type="button" onClick={() => setActiveNav("Semua Tugas")} className="flex items-center justify-between rounded-xl border border-white bg-white/80 p-3 text-left transition hover:border-amber-300 hover:bg-white">
                      <span><span className="block text-xs text-slate-500">Review tugas</span><span className="mt-1 block text-xl font-semibold text-slate-950">{pendingReviewCount}</span></span>
                      <ClipboardList className="h-5 w-5 text-amber-700" />
                    </button>
                    <button type="button" onClick={() => setActiveNav("Pengajuan Barang")} className="flex items-center justify-between rounded-xl border border-white bg-white/80 p-3 text-left transition hover:border-amber-300 hover:bg-white">
                      <span><span className="block text-xs text-slate-500">Pengajuan barang</span><span className="mt-1 block text-xl font-semibold text-slate-950">{pendingItemCount}</span></span>
                      <Package className="h-5 w-5 text-amber-700" />
                    </button>
                  </div>
                </section>

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <MetricCard icon={Sparkles} label="KPI Rata-Rata Tim" value={isLiveAdmin && averageKpi !== "—" ? `${averageKpi}/5` : "0 / Belum Dinilai"} detail="Skor gabungan 6 indikator kinerja" tone="gold" />
                  <MetricCard icon={TrendingUp} label="Tingkat Responsivitas Rata-Rata" value={isLiveAdmin && averageReviewedMetricPercent("kpiResponsivenessScore") !== null ? `${averageReviewedMetricPercent("kpiResponsivenessScore")}%` : "0% (Belum Dinilai)"} detail="Kecepatan respon setelah review atasan" tone="green" />
                  <MetricCard icon={ClipboardList} label="Kualitas Kerja Rata-Rata" value={isLiveAdmin && averageReviewedMetricPercent("kpiQualityScore") !== null ? `${averageReviewedMetricPercent("kpiQualityScore")}%` : "0% (Belum Dinilai)"} detail="Berdasarkan review hasil kerja atasan" tone="blue" />
                </section>

                <section className="rounded-2xl border border-amber-100/90 bg-white/90 p-5 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">Ringkasan Kinerja & Responsivitas Per Staff (Dari Data Kelola Karyawan)</h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {activeStaff.map((employee: any) => {
                      const staffTasks = rawTasks.filter((t: any) => t.staffName === employee.name || t.assignee === employee.name);
                      // A staff submission is stored as 'Submit Done'; only reviewAndCompleteTask writes kpiScore and final KPI fields.
                      const evaluatedTasks = staffTasks.filter(isAdminReviewedTask);
                      const hasEvidence = evaluatedTasks.length > 0;
                      const reviewedTaskScores = hasEvidence ? evaluatedTasks.map((task: any) => ({
                        quality: Number(task.kpiQualityScore),
                        responsiveness: Number(task.kpiResponsivenessScore),
                      })).filter((score: any) => Number.isFinite(score.quality) && Number.isFinite(score.responsiveness)) : [];
                      const qualityScore = reviewedTaskScores.length ? Math.round((reviewedTaskScores.reduce((sum: number, score: any) => sum + score.quality, 0) / reviewedTaskScores.length) / 5 * 100) : null;
                      const responsiveness = reviewedTaskScores.length ? Math.round((reviewedTaskScores.reduce((sum: number, score: any) => sum + score.responsiveness, 0) / reviewedTaskScores.length) / 5 * 100) : null;
                      // Strictly gated: if no tasks are admin-reviewed (status 'Selesai' and valid kpiScore), hasEvidence is false and percentages are strictly zero/unrated.
                      return (
                        <div key={employee.id || employee.name} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                          <div className="flex items-center justify-between">
                            <p className="font-semibold text-slate-900 text-xs">{employee.name}</p>
                            <span className="text-[10px] rounded bg-amber-100 px-1.5 py-0.5 text-amber-800 font-medium">{employee.role || employee.position || "Staff"}</span>
                          </div>
                          <div className="mt-3 space-y-2 text-xs">
                            {hasEvidence ? (
                              <>
                                <div>
                                  <div className="flex justify-between text-slate-600 mb-1">
                                    <span>Responsivitas</span>
                                    <span className="font-semibold text-slate-900">{responsiveness}%</span>
                                  </div>
                                  <div className="h-1.5 w-full rounded-full bg-slate-200">
                                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${responsiveness}%` }} />
                                  </div>
                                </div>
                                <div>
                                  <div className="flex justify-between text-slate-600 mb-1">
                                    <span>Kualitas Kerja</span>
                                    <span className="font-semibold text-slate-900">{qualityScore}%</span>
                                  </div>
                                  <div className="h-1.5 w-full rounded-full bg-slate-200">
                                    <div className="h-full rounded-full bg-amber-600" style={{ width: `${qualityScore}%` }} />
                                  </div>
                                </div>
                              </>
                            ) : (
                              <div className="py-3 text-center text-slate-400 italic">
                                Belum ada tugas selesai / Belum Dinilai
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-2xl border border-amber-100/90 bg-white/90 p-6 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                  <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">Kalender Bulanan Kinerja & Beban Kerja Staff</h3>
                      <p className="mt-1 text-xs text-slate-500">Pantau kesibukan dan deadline pekerjaan staff pada bulan {monthName} secara langsung di halaman ringkasan.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <select value={calendarStaffFilter} onChange={(e) => setCalendarStaffFilter(e.target.value)} className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-amber-400">
                        <option value="Semua">Semua Staff</option>
                        {staffList.map((sName) => <option key={sName} value={sName}>{sName}</option>)}
                      </select>
                      <select value={calendarStatusFilter} onChange={(e) => setCalendarStatusFilter(e.target.value)} className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-amber-400">
                        <option value="Semua">Semua Status</option>
                        <option value="Dalam Proses">Dalam Proses</option>
                        <option value="Submit Done">Submit Done</option>
                        <option value="Selesai">Selesai</option>
                        <option value="Tertunda">Tertunda</option>
                      </select>
                      <Badge className="border-amber-200 bg-amber-50 text-amber-800">{filteredWorkloadTasks.length} Tugas</Badge>
                    </div>
                  </div>

                  <div className="mt-6">
                    <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      <div className="text-rose-600">Min</div>
                      <div>Sen</div>
                      <div>Sel</div>
                      <div>Rab</div>
                      <div>Kam</div>
                      <div>Jum</div>
                      <div>Sab</div>
                    </div>
                    <div className="grid grid-cols-7 gap-2">
                      {days.map((dateStr, idx) => {
                        if (!dateStr) {
                          return <div key={`sum-empty-${idx}`} className="h-28 rounded-xl bg-slate-50/50 border border-slate-100/50" />;
                        }
                        const dayTasks = filteredWorkloadTasks.filter((t: any) => t.dueDate === dateStr);
                        const isSelected = selectedCalendarDate === dateStr;
                        const dayNum = dateStr.split("-")[2];
                        const isBusy = dayTasks.length >= 3;
                        const isMedium = dayTasks.length > 0 && dayTasks.length < 3;

                        return (
                          <div
                            key={dateStr}
                            onClick={() => setSelectedCalendarDate(dateStr)}
                            className={`h-32 rounded-xl border p-2 flex flex-col justify-between transition cursor-pointer overflow-y-auto ${
                              isSelected ? "border-amber-500 bg-amber-50/70 shadow-md ring-2 ring-amber-400/30" : isBusy ? "border-rose-300 bg-rose-50/40 hover:border-rose-400" : isMedium ? "border-amber-200 bg-amber-50/30 hover:border-amber-300" : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className={`text-xs font-bold ${Number(dayNum) === today.getDate() ? "bg-amber-600 text-white rounded-full w-6 h-6 flex items-center justify-center shadow" : "text-slate-700"}`}>
                                {Number(dayNum)}
                              </span>
                              {dayTasks.length > 0 ? (
                                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${isBusy ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"}`}>
                                  {dayTasks.length} tugas {isBusy ? "(Padat)" : ""}
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-300">Kosong</span>
                              )}
                            </div>
                            <div className="space-y-1 mt-1 overflow-hidden">
                              {dayTasks.slice(0, 2).map((t: any) => (
                                <div key={t.id} className="truncate rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-800 border border-slate-100 shadow-2xs" title={`${t.title} (${t.staffName})`}>
                                  <span className="font-semibold text-amber-800">{t.staffName.split(" ")[0]}:</span> {t.title}
                                </div>
                              ))}
                              {dayTasks.length > 2 && (
                                <p className="text-[9px] font-semibold text-amber-700 text-right">+{dayTasks.length - 2} lainnya</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {selectedCalendarDate && (
                    <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-slate-900">
                          Detail Kegiatan & Tugas pada Tanggal {new Date(`${selectedCalendarDate}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                        </h4>
                        <Button type="button" size="sm" variant="outline" onClick={() => setSelectedCalendarDate(null)} className="h-7 text-xs border-amber-200 text-slate-600">Tutup Detail</Button>
                      </div>
                      {selectedDateTasks.length === 0 ? (
                        <p className="text-xs text-slate-500 py-2">Tidak ada tugas pada tanggal ini.</p>
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {selectedDateTasks.map((t: any) => (
                            <div key={t.id} className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Badge className="border-amber-200 bg-amber-100 text-amber-900 text-[10px]">{t.staffName}</Badge>
                                <Badge className={t.status === "Selesai" ? "border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px]" : "border-slate-200 bg-slate-100 text-slate-700 text-[10px]"}>{t.status}</Badge>
                              </div>
                              <p className="text-xs font-bold text-slate-900">{t.title}</p>
                              <p className="text-[11px] text-slate-600 line-clamp-2">{t.description || "Tanpa deskripsi"}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>
            );
          })()}

          {activeNav === "Chat" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="flex items-center gap-2 text-base"><MessageSquare className="h-4 w-4 text-amber-700" />Chat Staff</CardTitle>
                  <p className="mt-1 text-xs text-slate-500">Gunakan Forum Umum untuk pengumuman bersama atau Chat Pribadi untuk berkomunikasi dengan satu staff.</p>
                </CardHeader>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                    <div className="flex gap-2">
                      <Button type="button" size="sm" variant={adminChatTab === "general" ? "default" : "outline"} onClick={() => setAdminChatTab("general")} className={adminChatTab === "general" ? "bg-[#17233d] text-white hover:bg-[#223252]" : "text-slate-700"}>Forum Umum</Button>
                      <Button type="button" size="sm" variant={adminChatTab === "private" ? "default" : "outline"} onClick={() => setAdminChatTab("private")} className={adminChatTab === "private" ? "bg-[#17233d] text-white hover:bg-[#223252]" : "text-slate-700"}>Chat Pribadi</Button>
                    </div>
                    {adminChatTab === "private" && (
                      <select value={adminChatRecipientId} onChange={(event) => setAdminChatRecipientId(event.target.value)} className="h-9 min-w-56 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-amber-400">
                        <option value="">Pilih staff</option>
                        {adminChatStaff.filter((staff: any) => String(staff.userId) !== String(user?.id)).map((staff: any) => <option key={staff.id} value={String(staff.userId)}>{staff.personName} {staff.divisi ? `(${staff.divisi})` : ""}</option>)}
                      </select>
                    )}
                  </div>
                  <div className="flex h-[28rem] flex-col gap-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    {!isLiveAdmin ? <div className="flex h-full items-center justify-center text-center text-xs text-slate-400">Masuk sebagai Admin untuk melihat pesan.</div> : adminChatQuery.isLoading ? <div className="flex h-full items-center justify-center text-xs text-slate-400">Memuat pesan...</div> : (adminChatQuery.data ?? []).length === 0 ? <div className="flex h-full items-center justify-center text-center text-xs text-slate-400">Belum ada pesan di ruang ini.</div> : (adminChatQuery.data ?? []).map((message: any) => {
                      const ownMessage = String(message.senderId) === String(user?.id);
                      return <div key={message.id} className={`max-w-[85%] rounded-xl border p-3 shadow-sm ${ownMessage ? "ml-auto border-amber-200 bg-amber-50" : "border-slate-100 bg-white"}`}><div className="flex items-center justify-between gap-4"><p className="text-xs font-semibold text-amber-900">{message.senderName || "Staff"}</p><span className="text-[10px] text-slate-400">{new Date(message.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span></div><p className="mt-1 text-sm leading-6 text-slate-700">{message.message}</p></div>;
                    })}
                  </div>
                  <form onSubmit={(event) => { event.preventDefault(); sendAdminChatMessage(); }} className="flex gap-2">
                    <Input value={adminChatInput} onChange={(event) => setAdminChatInput(event.target.value)} placeholder={adminChatTab === "private" && !adminChatRecipientId ? "Pilih staff terlebih dahulu..." : "Tulis pesan..."} disabled={!isLiveAdmin || (adminChatTab === "private" && !adminChatRecipientId)} className="h-11 border-slate-200 bg-white" />
                    <Button type="submit" disabled={!isLiveAdmin || adminSendChatMutation.isPending || (adminChatTab === "private" && !adminChatRecipientId)} className="h-11 bg-[#17233d] text-white hover:bg-[#223252]"><Send className="mr-2 h-4 w-4" />Kirim</Button>
                  </form>
                </CardContent>
              </Card>
            </section>
          )}

          {activeNav === "Kelola Karyawan" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">Manajemen Karyawan & Hak Akses</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Kelola nama, divisi, jabatan, kode akses, saldo cuti, dan izin menu Inventaris setiap karyawan.</p>
                    <div className="relative mt-3 w-full max-w-md"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={staffSearch} onChange={(event) => setStaffSearch(event.target.value)} placeholder="Cari nama, divisi, atau kode akses" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-amber-400" /></div>
                  </div>
                  <Button type="button" onClick={() => setShowAddStaffModal(true)} className="bg-[#17233d] text-white hover:bg-[#223252]">
                    <UsersRound className="mr-2 h-4 w-4" /> Tambah Karyawan
                  </Button>
                </CardHeader>
                <CardContent ref={staffTableScrollRef} className="min-w-0 max-w-full overflow-x-auto overscroll-x-contain p-0">
                  <table className="min-w-[1180px] text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400">
                      <tr>
                        <th className="px-5 py-4 font-medium">Nama</th>
                        <th className="px-5 py-4 font-medium">Divisi</th>
                        <th className="px-5 py-4 font-medium">Bagian</th>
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
                          <td className="px-5 py-4"><Badge className="border-violet-200 bg-violet-50 text-violet-700">{(departmentsQuery.data ?? []).find((department: any) => department.id === st.departmentId)?.name ?? "Belum ditentukan"}</Badge></td>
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
                                if (isLiveAdmin) updateStaffMutation.mutate({ staffId: st.id, personName: st.personName, divisi: st.divisi, departmentId: st.departmentId ?? null, jabatan: st.jabatan, canManageRoomBooking: Boolean(st.canManageRoomBooking), canManageInventory: Boolean(st.canManageInventory), status: nextStatus });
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

          {activeNav === "Upload Absensi (CSV/XLS)" && (
            <section className="space-y-5">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Absensi & Kinerja</p>
                <h2 className="text-lg font-bold text-slate-900">Upload & Proses Absensi (CSV/XLS)</h2>
                <p className="mt-1 max-w-2xl text-xs text-slate-500">Unggah data mentah absensi untuk membuat laporan kehadiran per staff. Riwayat laporan dan dataset tersimpan tetap tersedia di halaman ini.</p>
              </div>
              <AttendanceUploader />
            </section>
          )}

          {activeNav === "Absensi Detail" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">Ringkasan Kehadiran per Staff</CardTitle>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={handleExportAttendance} disabled={analyticsQuery.isLoading || !attendanceView.available} className="border-amber-200 text-amber-800"><Download className="mr-1.5 h-3.5 w-3.5" />Export CSV</Button>
                      <Button type="button" size="sm" variant="outline" onClick={handlePrintAttendance} disabled={analyticsQuery.isLoading || !attendanceView.available} className="border-amber-200 text-amber-800"><Printer className="mr-1.5 h-3.5 w-3.5" />Cetak</Button>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Periode aktif: {displayedPeriod}. Klik tombol Detail untuk melihat rincian harian.</p>
                    <p className="mt-2 max-w-3xl text-xs leading-5 text-slate-500">{ATTENDANCE_FORMULA_DESCRIPTION}</p>
                    {liveStaff.some(staff => staff.datasetAvailable && !staff.attendanceMatched) && <p className="mt-2 text-xs leading-5 text-amber-700">{ATTENDANCE_UNMAPPED_DESCRIPTION}</p>}
                    {!attendanceView.available && <p className="mt-2 text-xs text-amber-700">{analyticsQuery.isLoading ? "Memuat data absensi…" : "Dataset absensi belum tersedia; tidak ada angka kehadiran asumsi."}</p>}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama staff" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-amber-400" />
                  </div>
                </CardHeader>
                <CardContent className="overflow-x-auto p-0">
                  <p className="px-3 pt-3 text-[11px] text-slate-500 lg:hidden">Geser tabel ke samping untuk melihat seluruh kolom.</p>
                  <table className="w-full min-w-[1000px] text-xs [&_th]:px-3 [&_td]:px-3 [&_th]:tracking-normal">
                    <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400">
                      <tr>
                        <th className="px-5 py-4 font-medium">Staff</th>
                        <th className="px-5 py-4 font-medium">Total hari kerja (Senin–Jumat)</th>
                        <th className="px-5 py-4 font-medium">Total hadir (termasuk terlambat)</th>
                        <th className="px-5 py-4 font-medium">Tepat waktu</th>
                        <th className="px-5 py-4 font-medium">Terlambat (hari)</th>
                        <th className="px-5 py-4 font-medium">Tidak hadir</th>
                        <th className="px-5 py-4 font-medium">Kehadiran %</th>
                        <th className="px-5 py-4 font-medium">Disiplin hadir %</th>
                        <th className="px-5 py-4 font-medium">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {liveStaff.filter((staff) => `${staff.name} ${staff.role}`.toLowerCase().includes(query.toLowerCase())).map((staff) => {
                        const rateNum = staff.disciplineRate;
                        return (
                          <tr key={staff.name} className="hover:bg-amber-50/30">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <Avatar className="h-9 w-9 border border-amber-100 bg-amber-50">
                                  <AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">{staff.initials}</AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="font-medium text-slate-800">{staff.name}</p>
                                  {staff.datasetAvailable && !staff.attendanceMatched && <Badge className="mt-1 max-w-40 whitespace-normal border-amber-200 bg-amber-50 text-[10px] text-amber-800">Data absensi belum terpetakan</Badge>}
                                  <p className="text-xs text-slate-400">{staff.role}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4 text-slate-600">{staff.datasetAvailable ? `${staff.totalDays} hari` : "—"}</td>
                            <td className="px-5 py-4 font-semibold text-emerald-700">{staff.datasetAvailable ? `${staff.presentDays} hari` : "—"}</td>
                            <td className="px-5 py-4 text-emerald-700">{staff.datasetAvailable ? `${staff.onTimeDays} hari` : "—"}</td>
                            <td className="px-5 py-4 font-medium text-amber-700">{staff.datasetAvailable ? `${staff.lateDays} hari` : "—"}</td>
                            <td className="px-5 py-4 text-rose-700">{staff.datasetAvailable && staff.attendanceMatched ? `${staff.absentDays} hari` : "—"}{staff.incompleteDays > 0 && <p className="mt-1 text-xs text-orange-600">{staff.incompleteDays} catatan perlu diperhatikan</p>}</td>
                            <td className="px-5 py-4 font-semibold text-emerald-700">{staff.attendancePercent}</td>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-800">{staff.attendance}</span>
                                <div className="h-1.5 w-16 rounded-full bg-slate-100">
                                  <div className={`h-full rounded-full ${rateNum >= 85 ? "bg-emerald-500" : rateNum >= 70 ? "bg-amber-500" : "bg-rose-500"}`} style={{ width: `${staff.disciplineRate}%` }} />
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <Button type="button" size="sm" onClick={() => setSelectedStaffDetail(staff.name)} className="bg-amber-700 text-xs text-white hover:bg-amber-800">Detail Harian</Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </CardContent>
              </Card>

              {selectedStaffDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                  <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">Rincian Kehadiran Harian: {selectedStaffDetail}</h3>
                        <p className="text-xs text-slate-500">Periode aktif: {displayedPeriod}</p>
                        {liveStaff.some(staff => staff.name === selectedStaffDetail && !staff.attendanceMatched) && <p className="mt-2 text-xs text-amber-700">{ATTENDANCE_UNMAPPED_DESCRIPTION}</p>}
                      </div>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setSelectedStaffDetail(null)}>Tutup</Button>
                    </div>
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400">
                          <tr>
                            <th className="px-4 py-3">Tanggal</th>
                            <th className="px-4 py-3">Check In</th>
                            <th className="px-4 py-3">Check Out</th>
                            <th className="px-4 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {attendanceRowsForView.filter((row: any) => normalizeAttendanceStaffName(row.staff) === normalizeAttendanceStaffName(selectedStaffDetail)).map((row: any, idx: number) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="px-4 py-3 text-slate-600">{row.date}</td>
                              <td className="px-4 py-3 text-slate-800 font-medium">{row.in}</td>
                              <td className="px-4 py-3 text-slate-800 font-medium">{row.out}</td>
                              <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {activeNav === "Kinerja Staff" && (
            <section className="space-y-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Absensi & Kinerja</p>
                  <h2 className="text-lg font-bold text-slate-900">Kinerja Staff</h2>
                  <p className="mt-1 max-w-2xl text-xs text-slate-500">Detail seluruh staff dalam satu laporan. Nilai KPI dan enam indikator hanya muncul setelah tugas selesai dan direview admin; tugas Tertunda tidak dihitung.</p>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  <div className="grid w-full grid-cols-2 gap-2 sm:w-auto">
                    <div className="space-y-1"><Label htmlFor="kinerja-start-date" className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Dari tanggal</Label><Input id="kinerja-start-date" type="date" value={kinerjaStartDate} onChange={(event) => setKinerjaStartDate(event.target.value)} className="h-10 w-full border-slate-200 text-xs sm:w-36" /></div>
                    <div className="space-y-1"><Label htmlFor="kinerja-end-date" className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Sampai tanggal</Label><Input id="kinerja-end-date" type="date" value={kinerjaEndDate} onChange={(event) => setKinerjaEndDate(event.target.value)} className="h-10 w-full border-slate-200 text-xs sm:w-36" /></div>
                  </div>
                  <div className="relative w-full sm:w-56">
                    <Label htmlFor="kinerja-staff-search" className="sr-only">Cari nama staff</Label>
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input id="kinerja-staff-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama staff" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-amber-400" />
                  </div>
                  <Button type="button" variant="outline" onClick={handleExportKinerjaStaff} disabled={!kinerjaPeriodValid || kinerjaAnalyticsQuery.isFetching || kinerjaAnalyticsQuery.isError} className="h-10 border-amber-200 text-amber-800 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50">
                    <Download className="mr-2 h-4 w-4" /> Export
                  </Button>
                  <Button type="button" onClick={handlePrintKinerjaStaff} disabled={!kinerjaPeriodValid || kinerjaAnalyticsQuery.isFetching || kinerjaAnalyticsQuery.isError} className="h-10 bg-amber-800 text-white hover:bg-amber-900 disabled:cursor-not-allowed disabled:opacity-50">
                    <Printer className="mr-2 h-4 w-4" /> Cetak
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard icon={UsersRound} label="Staff dalam laporan" value={String(kinerjaReportRows.length)} detail="Mengikuti data Kelola Karyawan" tone="gold" />
                <MetricCard icon={CheckCircle2} label="Staff sudah dinilai" value={String(kinerjaReportRows.filter((row) => row.reviewedTasks > 0).length)} detail="Minimal satu tugas direview admin" tone="green" />
                <MetricCard icon={BarChart3} label="KPI rata-rata" value={(() => { const values = kinerjaReportRows.map((row) => row.kpiPercent).filter((value): value is number => value !== null); return values.length ? `${Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)}%` : "0%"; })()} detail="Belum dinilai tetap 0%" tone="blue" />
                <MetricCard icon={AlertTriangle} label="Disiplin checklist <50%" value={String(checklistDisciplineAlerts.length)} detail="Butuh perhatian Admin" tone={checklistDisciplineAlerts.length > 0 ? "purple" : "green"} />
              </div>

              {checklistDisciplineAlerts.length > 0 && <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"><div className="flex flex-wrap items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" />Perlu perhatian: disiplin checklist acara di bawah 50%</div><p className="mt-1 text-xs leading-5 text-rose-800">{checklistDisciplineAlerts.map((row) => `${row.name} (${row.checklistDisciplinePercent}% · ${row.checklistDisciplineTimely}/${row.checklistDisciplineTotal} tepat waktu)`).join(" · ")}. Nilai ini berdiri sendiri dari KPI tugas dan dihitung setelah batas pengumpulan acara lewat.</p></div>}

              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="flex flex-col gap-1 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">Detail Kinerja Seluruh Staff</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Periode tugas, penilaian & absensi: {kinerjaPeriodLabel}.</p>
                    <p className="mt-2 max-w-3xl text-xs leading-5 text-slate-500">{ATTENDANCE_FORMULA_DESCRIPTION}</p>
                    {kinerjaAnalyticsQuery.isLoading && <p className="mt-2 text-xs text-slate-500">Memuat absensi periode Kinerja…</p>}
                    {kinerjaAnalyticsQuery.isError && <p className="mt-2 text-xs text-rose-700">Data absensi periode Kinerja belum dapat dimuat: {kinerjaAnalyticsQuery.error.message}</p>}
                    {kinerjaStaff.some(staff => staff.datasetAvailable && !staff.attendanceMatched) && <p className="mt-2 text-xs leading-5 text-amber-700">{ATTENDANCE_UNMAPPED_DESCRIPTION}</p>}
                    {!kinerjaAttendanceView.available && !kinerjaAnalyticsQuery.isLoading && !kinerjaAnalyticsQuery.isError && <p className="mt-2 text-xs text-amber-700">Dataset absensi belum tersedia.</p>}
                    {!kinerjaPeriodValid && <p className="mt-2 text-xs font-semibold text-rose-600">Tanggal mulai harus sama dengan atau lebih awal dari tanggal akhir.</p>}
                  </div>
                  <Badge className="w-fit border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50">{kinerjaReportRows.length} staff</Badge>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="hidden overflow-x-auto lg:block">
                    <table className="w-full min-w-[2200px] text-sm">
                      <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.1em] text-slate-400">
                        <tr>
                          <th className="px-5 py-4 font-medium">Staff</th>
                          <th className="px-5 py-4 font-medium">KPI</th>
                          <th className="px-5 py-4 font-medium">Ketepatan Waktu</th>
                          <th className="px-5 py-4 font-medium">Kualitas</th>
                          <th className="px-5 py-4 font-medium">Responsivitas</th>
                          <th className="px-5 py-4 font-medium">Dokumentasi</th>
                          <th className="px-5 py-4 font-medium">Disiplin Checklist</th>
                          <th className="px-5 py-4 font-medium">Komunikasi</th>
                          <th className="px-5 py-4 font-medium">Kreativitas</th>
                          <th className="px-5 py-4 font-medium">Total hari kerja</th>
                          <th className="px-5 py-4 font-medium">Total hadir (termasuk terlambat)</th>
                          <th className="px-5 py-4 font-medium">Tepat waktu</th>
                          <th className="px-5 py-4 font-medium">Terlambat (hari)</th>
                          <th className="px-5 py-4 font-medium">Tidak hadir</th>
                          <th className="px-5 py-4 font-medium">Kehadiran %</th>
                          <th className="px-5 py-4 font-medium">Disiplin hadir %</th>
                          <th className="px-5 py-4 font-medium">Tugas</th>
                          <th className="px-5 py-4 font-medium">Status</th>
                          <th className="px-5 py-4 font-medium">Laporan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {kinerjaReportRows.length === 0 ? (
                          <tr><td colSpan={19} className="px-5 py-12 text-center text-sm text-slate-500">Belum ada staff yang sesuai dengan pencarian.</td></tr>
                        ) : kinerjaReportRows.map((row) => (
                          <tr key={row.name} className="align-top hover:bg-amber-50/30">
                            <td className="px-5 py-4"><div className="flex items-center gap-3"><Avatar className="h-9 w-9 border border-amber-100 bg-amber-50"><AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">{row.name.split(" ").map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase()}</AvatarFallback></Avatar><div><p className="font-medium text-slate-800">{row.name}</p><p className="text-xs text-slate-400">{row.role}</p>{row.datasetAvailable && !row.attendanceMatched && <p className="mt-1 text-xs text-amber-700">Data absensi belum terpetakan</p>}</div></div></td>
                            <td className="px-5 py-4 font-semibold text-amber-900">{formatReportPercent(row.kpiPercent)}</td>
                            <td className="px-5 py-4 text-slate-600">{formatReportPercent(row.timelinessPercent)}</td>
                            <td className="px-5 py-4 text-slate-600">{formatReportPercent(row.qualityPercent)}</td>
                            <td className="px-5 py-4 text-slate-600">{formatReportPercent(row.responsivenessPercent)}</td>
                            <td className="px-5 py-4 text-slate-600">{formatReportPercent(row.documentationPercent)}</td>
                            <td className="px-5 py-4"><span className={row.checklistDisciplinePercent !== null && row.checklistDisciplinePercent < 50 ? "font-semibold text-rose-700" : "font-medium text-violet-800"}>{formatReportPercent(row.checklistDisciplinePercent)}</span><p className="mt-1 text-xs text-slate-400">{row.checklistDisciplineTotal > 0 ? `${row.checklistDisciplineTimely}/${row.checklistDisciplineTotal} tepat waktu` : "Belum ada acara"}</p></td>
                            <td className="px-5 py-4 text-slate-600">{formatReportPercent(row.communicationPercent)}</td>
                            <td className="px-5 py-4 text-slate-600">{formatReportPercent(row.creativityPercent)}</td>
                            <td className="px-5 py-4 text-slate-600">{row.datasetAvailable ? row.totalDays : "—"}</td>
                            <td className="px-5 py-4 text-emerald-700">{row.datasetAvailable ? row.presentDays : "—"}</td>
                            <td className="px-5 py-4 text-emerald-700">{row.datasetAvailable ? row.onTimeDays : "—"}</td>
                            <td className="px-5 py-4 text-amber-700">{row.datasetAvailable ? row.lateDays : "—"}</td>
                            <td className="px-5 py-4 text-rose-700">{row.datasetAvailable && row.attendanceMatched ? row.absentDays : "—"}</td>
                            <td className="px-5 py-4 font-semibold text-emerald-700">{row.attendancePercent}</td>
                            <td className="px-5 py-4 font-semibold text-slate-800">{row.attendance}</td>
                            <td className="px-5 py-4 text-slate-600"><span className="font-medium text-slate-800">{row.completedTasks}/{row.totalTasks}</span><p className="mt-1 text-xs text-slate-400">{row.reviewedTasks} direview</p></td>
                            <td className="px-5 py-4"><Badge className={row.status === "Baik" ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50" : row.status === "Belum Dinilai" ? "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-50" : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50"}>{row.status}</Badge></td>
                            <td className="px-5 py-4"><Button type="button" size="sm" variant="outline" onClick={() => handlePrintIndividualKinerjaStaff(row)} disabled={!kinerjaPeriodValid || kinerjaAnalyticsQuery.isFetching || kinerjaAnalyticsQuery.isError} className="whitespace-nowrap border-amber-200 text-amber-800 hover:bg-amber-50"><Printer className="mr-1.5 h-3.5 w-3.5" /> PDF Staff</Button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="space-y-3 p-3 sm:p-4 lg:hidden">
                    {kinerjaReportRows.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">Belum ada staff yang sesuai dengan pencarian.</div>
                    ) : kinerjaReportRows.map((row) => (
                      <article key={row.name} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <Avatar className="h-10 w-10 shrink-0 border border-amber-100 bg-amber-50"><AvatarFallback className="bg-amber-50 text-xs font-semibold text-amber-800">{row.name.split(" ").map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                            <div className="min-w-0"><p className="truncate font-semibold text-slate-900">{row.name}</p><p className="truncate text-xs text-slate-500">{row.role}</p>{row.datasetAvailable && !row.attendanceMatched && <p className="mt-1 text-xs text-amber-700">Data absensi belum terpetakan</p>}</div>
                          </div>
                          <Badge className={row.status === "Baik" ? "shrink-0 border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50" : row.status === "Belum Dinilai" ? "shrink-0 border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-50" : "shrink-0 border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50"}>{row.status}</Badge>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                          <div className="col-span-2 rounded-xl bg-amber-50 p-3"><p className="text-slate-500">KPI gabungan</p><p className="mt-1 text-lg font-bold text-amber-900">{formatReportPercent(row.kpiPercent)}</p></div>
                          <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Ketepatan</p><p className="mt-1 font-semibold text-slate-800">{formatReportPercent(row.timelinessPercent)}</p></div>
                          <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Kualitas</p><p className="mt-1 font-semibold text-slate-800">{formatReportPercent(row.qualityPercent)}</p></div>
                          <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Responsivitas</p><p className="mt-1 font-semibold text-slate-800">{formatReportPercent(row.responsivenessPercent)}</p></div>
                          <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Dokumentasi</p><p className="mt-1 font-semibold text-slate-800">{formatReportPercent(row.documentationPercent)}</p></div>
                          <div className={`rounded-xl p-3 ${row.checklistDisciplinePercent !== null && row.checklistDisciplinePercent < 50 ? "bg-rose-50" : "bg-violet-50"}`}><p className="text-slate-500">Disiplin checklist</p><p className={`mt-1 font-semibold ${row.checklistDisciplinePercent !== null && row.checklistDisciplinePercent < 50 ? "text-rose-700" : "text-violet-800"}`}>{formatReportPercent(row.checklistDisciplinePercent)}</p><p className="mt-1 text-[10px] text-slate-500">{row.checklistDisciplineTotal > 0 ? `${row.checklistDisciplineTimely}/${row.checklistDisciplineTotal} tepat waktu` : "Belum ada acara"}</p></div>
                          <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Komunikasi</p><p className="mt-1 font-semibold text-slate-800">{formatReportPercent(row.communicationPercent)}</p></div>
                          <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Kreativitas</p><p className="mt-1 font-semibold text-slate-800">{formatReportPercent(row.creativityPercent)}</p></div>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs"><div><p className="font-semibold text-emerald-700">Kehadiran {row.attendancePercent} · Disiplin hadir {row.attendance}</p><p className="mt-1 text-slate-500">{row.datasetAvailable ? `${row.totalDays} hari kerja · ${row.presentDays} hadir (termasuk terlambat) · ${row.onTimeDays} tepat waktu · ${row.lateDays} terlambat · ${row.attendanceMatched ? `${row.absentDays} tidak hadir` : "tidak hadir belum terverifikasi"}` : "Dataset absensi belum tersedia"}</p></div><div className="text-right"><p className="font-semibold text-slate-800">Tugas {row.completedTasks}/{row.totalTasks}</p><p className="mt-1 text-slate-500">{row.reviewedTasks} direview</p></div></div>
                        <Button type="button" size="sm" variant="outline" onClick={() => handlePrintIndividualKinerjaStaff(row)} disabled={!kinerjaPeriodValid || kinerjaAnalyticsQuery.isFetching || kinerjaAnalyticsQuery.isError} className="mt-3 w-full border-amber-200 text-amber-800 hover:bg-amber-50"><Printer className="mr-1.5 h-3.5 w-3.5" /> Cetak PDF Staff</Button>
                      </article>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

          {activeNav === "Persetujuan Cuti" && (
            <section className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3"><MetricCard icon={FileText} label="Menunggu keputusan" value={String(pendingLeaveCount)} detail="Pengajuan aktif" tone="purple" /><MetricCard icon={CheckCircle2} label="Sudah direspons" value={String(activeRequests.filter((request) => (requestStates[request.id] ?? ("backendStatus" in request && request.backendStatus === "pending" ? "Menunggu" : "Disetujui")) !== "Menunggu").length)} detail="Disetujui atau ditolak" tone="green" /><MetricCard icon={WalletCards} label="Saldo cuti tim" value={isLiveAdmin ? `${(staffProfilesQuery.data ?? []).reduce((sum, profile) => sum + Number(profile.annualLeaveBalance ?? 0), 0)} hari` : "—"} detail="Dapat diubah di Kelola Karyawan" tone="gold" /></div>
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]"><CardHeader className="border-b border-slate-100"><CardTitle className="text-base">Antrian pengajuan cuti</CardTitle><p className="mt-1 text-xs text-slate-500">Periksa periode, alasan, saldo, dan berikan keterangan sebelum mengambil keputusan.</p></CardHeader><CardContent className="space-y-4 p-5">{activeRequests.filter((request) => (requestStates[request.id] ?? ("backendStatus" in request && request.backendStatus === "pending" ? "Menunggu" : "Disetujui")) === "Menunggu").map((request) => { const profile = (staffProfilesQuery.data ?? []).find((item) => item.userId === (request as any).userId); return <div key={request.id} className="rounded-2xl border border-amber-200 bg-[#fffdf8] p-4"><div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"><div><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-slate-900">{request.name}</p><Badge className="border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50">{request.type}</Badge></div><p className="mt-2 text-sm text-slate-600">{request.period} · {request.days}</p><p className="mt-1 text-xs text-slate-400">Diajukan {request.submitted} · {request.reason}</p>{profile && <p className="mt-2 text-xs font-medium text-emerald-700">Saldo tersedia: {profile.annualLeaveBalance} hari</p>}</div>                        <div className="flex min-w-[230px] flex-col gap-2"><textarea value={leaveNoteDraft[request.id] ?? ""} onChange={(event) => setLeaveNoteDraft((current) => ({ ...current, [request.id]: event.target.value }))} placeholder="Keterangan Admin (opsional, wajib diisi saat menolak)" className="h-20 rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-amber-400" /><div className="flex flex-wrap items-center justify-end gap-2"><Button type="button" size="sm" onClick={() => updateRequest(request.id, "Disetujui", leaveNoteDraft[request.id])} className="bg-emerald-700 text-white hover:bg-emerald-800"><Check className="mr-1.5 h-3.5 w-3.5" />Setujui</Button><Button type="button" size="sm" variant="outline" onClick={() => { if (!leaveNoteDraft[request.id]?.trim()) { setToastMsg("Keterangan wajib diisi untuk penolakan cuti."); window.setTimeout(() => setToastMsg(""), 3000); return; } updateRequest(request.id, "Ditolak", leaveNoteDraft[request.id]); }} className="border-rose-200 text-rose-700 hover:bg-rose-50"><X className="mr-1.5 h-3.5 w-3.5" />Tolak</Button><Button type="button" size="sm" variant="outline" onClick={() => { if (window.confirm("Hapus pengajuan cuti ini?")) { if (isLiveAdmin) deleteLeaveMutation.mutate({ requestId: request.id }); else { setRequestStates((c) => ({ ...c, [request.id]: "Dihapus" })); setToastMsg("Pengajuan cuti dihapus."); window.setTimeout(() => setToastMsg(""), 3000); } } }} className="border-rose-200 text-rose-700 hover:bg-rose-50">Hapus</Button></div></div></div></div>; })}{activeRequests.filter((request) => (requestStates[request.id] ?? ("backendStatus" in request && request.backendStatus === "pending" ? "Menunggu" : "Disetujui")) === "Menunggu").length === 0 && <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">Tidak ada pengajuan cuti yang menunggu keputusan.</div>}</CardContent></Card>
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
                                    setToastMsg("Pengajuan barang disetujui dalam mode demo.");
                                    window.setTimeout(() => setToastMsg(""), 3000);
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
                                    if (!itemNoteDraft[req.id]?.trim()) { setToastMsg("Keterangan wajib diisi untuk penolakan pengajuan barang."); window.setTimeout(() => setToastMsg(""), 3000); return; }
                                    updateItemMutation.mutate({ requestId: req.id, status: "rejected", adminNote: itemNoteDraft[req.id] });
                                  } else {
                                    setRequestStates((c) => ({ ...c, [statusKey]: "Ditolak" }));
                                    setToastMsg("Pengajuan barang ditolak dalam mode demo.");
                                    window.setTimeout(() => setToastMsg(""), 3000);
                                  }
                                }}
                                className="border-rose-200 text-rose-700 hover:bg-rose-50"
                              >
                                <X className="mr-1.5 h-3.5 w-3.5" /> Tolak
                              </Button>
                            </>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (window.confirm("Hapus pengajuan barang ini?")) {
                                if (isLiveAdmin) {
                                  deleteItemMutation.mutate({ requestId: req.id });
                                } else {
                                  setRequestStates((c) => ({ ...c, [statusKey]: "Dihapus" }));
                                  setToastMsg("Pengajuan barang dihapus.");
                                  window.setTimeout(() => setToastMsg(""), 3000);
                                }
                              }
                            }}
                            className="border-rose-200 text-rose-700 hover:bg-rose-50"
                          >
                            Hapus
                          </Button>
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

          {activeNav === "Pengumuman" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-base">Kirim Pengumuman Baru ke Portal Staff</CardTitle>
                  <p className="mt-1 text-xs text-slate-500">Buat pengumuman penting yang akan langsung tampil di beranda Portal Staff.</p>
                </CardHeader>
                <CardContent className="p-6">
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const formData = new FormData(form);
                    const title = String(formData.get("title") || "").trim();
                    const content = String(formData.get("content") || "").trim();
                    const category = String(formData.get("category") || "Umum");
                    if (!title || !content) {
                      toast.error("Judul dan isi pengumuman wajib diisi.");
                      return;
                    }
                    createAnnouncementMutation.mutate({ title, content, category });
                    form.reset();
                  }} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label className="text-xs font-medium text-slate-700">Judul Pengumuman</Label>
                        <Input name="title" placeholder="Contoh: Jadwal Ibadah Raya & Briefing Pelayan" className="mt-1 h-9 text-xs" required />
                      </div>
                      <div>
                        <Label className="text-xs font-medium text-slate-700">Kategori</Label>
                        <select name="category" className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs outline-none focus:border-amber-400">
                          <option value="Umum">Umum</option>
                          <option value="Penting">Penting / Darurat</option>
                          <option value="Jadwal & Ibadah">Jadwal & Ibadah</option>
                          <option value="HR & Absensi">HR & Absensi</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-slate-700">Isi Pengumuman / Pesan</Label>
                      <Textarea name="content" placeholder="Tuliskan isi pengumuman lengkap untuk seluruh staff..." className="mt-1 min-h-[100px] text-xs p-3" required />
                    </div>
                    <Button type="submit" disabled={createAnnouncementMutation.isPending} className="bg-[#17233d] text-xs text-white hover:bg-[#223252]">
                      <Send className="mr-1.5 h-3.5 w-3.5" /> Terbitkan Pengumuman
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-base">Daftar Pengumuman Aktif</CardTitle>
                  <p className="mt-1 text-xs text-slate-500">Semua pengumuman yang pernah diterbitkan.</p>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  {announcementsQuery.isLoading ? (
                    <div className="py-8 text-center text-xs text-slate-400">Memuat pengumuman...</div>
                  ) : (!announcementsQuery.data || announcementsQuery.data.length === 0) ? (
                    <div className="py-8 text-center text-xs text-slate-500">Belum ada pengumuman yang diterbitkan.</div>
                  ) : (
                    announcementsQuery.data.map((ann: any) => (
                      <div key={ann.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge className="border-amber-200 bg-amber-50 text-amber-800 text-[10px]">{ann.category}</Badge>
                            <span className="text-[11px] text-slate-400">{new Date(ann.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900">{ann.title}</h4>
                          <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{ann.content}</p>
                          <p className="text-[10px] text-slate-400">Oleh: {ann.createdBy}</p>
                        </div>
                        <Button type="button" size="sm" variant="destructive" onClick={() => deleteAnnouncementMutation.mutate({ id: ann.id })} className="bg-rose-600 text-xs text-white hover:bg-rose-700">
                          Hapus
                        </Button>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </section>
          )}

          {activeNav === "Kode Akses Telegram" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Pengelolaan Kode Akses Bot Telegram</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Kelola dan rotasi kode akses yang diperlukan jemaat atau PIC untuk melakukan pemesanan ruangan via bot Telegram.</p>
                  </div>
                  <Button type="button" onClick={() => {
                    const code = prompt("Masukkan Kode Akses baru (mis. RUANGIC2026):");
                    if (!code) return;
                    const desc = prompt("Keterangan / Cabang / PIC:") || "Akses Bot Telegram";
                    if (isLiveAdmin) {
                      createTelegramCodeMutation.mutate({ code: code.toUpperCase().trim(), description: desc });
                    } else {
                      setDemoTelegramCodes([{ id: Date.now(), code: code.toUpperCase().trim(), description: desc, isActive: true, createdAt: new Date().toISOString() }, ...demoTelegramCodes]);
                      setToastMsg("Kode akses ditambahkan.");
                      window.setTimeout(() => setToastMsg(""), 3000);
                    }
                  }} className="bg-[#17233d] text-white hover:bg-[#223252]">
                    <Sparkles className="mr-2 h-4 w-4" /> Buat Kode Akses Baru
                  </Button>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full min-w-[700px] text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400">
                      <tr>
                        <th className="px-5 py-4 font-medium">Kode Akses</th>
                        <th className="px-5 py-4 font-medium">Keterangan</th>
                        <th className="px-5 py-4 font-medium">Status</th>
                        <th className="px-5 py-4 font-medium">Dibuat</th>
                        <th className="px-5 py-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(isLiveAdmin ? (telegramCodesQuery.data ?? []) : demoTelegramCodes).map((item) => (
                        <tr key={item.id} className="hover:bg-amber-50/30">
                          <td className="px-5 py-4 font-mono font-bold text-amber-800">{item.code}</td>
                          <td className="px-5 py-4 text-slate-700">{item.description || "—"}</td>
                          <td className="px-5 py-4">
                            <Badge className={item.isActive ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-100 text-slate-500"}>
                              {item.isActive ? "Aktif" : "Nonaktif"}
                            </Badge>
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-500">{new Date(item.createdAt ?? Date.now()).toLocaleDateString("id-ID")}</td>
                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button type="button" size="sm" variant="outline" onClick={() => {
                                if (isLiveAdmin) toggleTelegramCodeMutation.mutate({ id: item.id, isActive: !item.isActive });
                                else {
                                  setDemoTelegramCodes(demoTelegramCodes.map(c => c.id === item.id ? { ...c, isActive: !c.isActive } : c));
                                  setToastMsg("Status kode diubah.");
                                  window.setTimeout(() => setToastMsg(""), 3000);
                                }
                              }} className="border-amber-200 text-xs text-amber-800 hover:bg-amber-50">
                                {item.isActive ? "Nonaktifkan" : "Aktifkan"}
                              </Button>
                              <Button type="button" size="sm" variant="outline" onClick={() => {
                                if (isLiveAdmin) deleteTelegramCodeMutation.mutate({ id: item.id });
                                else {
                                  setDemoTelegramCodes(demoTelegramCodes.filter(c => c.id !== item.id));
                                  setToastMsg("Kode dihapus.");
                                  window.setTimeout(() => setToastMsg(""), 3000);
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

          {activeNav === "Backup & Restore" && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="flex items-center gap-2 text-base"><Cloud className="h-4 w-4 text-amber-700" />Backup &amp; Restore</CardTitle>
                  <p className="mt-1 text-xs leading-5 text-slate-500">Simpan salinan data sistem ke Google Drive dan/atau Google Sheets. Backup hanya dapat dijalankan oleh Admin.</p>
                </CardHeader>
                <CardContent className="space-y-5 p-5">
                    <div className="space-y-2">
                      <Label htmlFor="backup-spreadsheet-id">Spreadsheet ID atau URL Google Sheets</Label>
                      <Input id="backup-spreadsheet-id" value={backupSpreadsheetId} onChange={(event) => setBackupSpreadsheetId(event.target.value)} placeholder="Contoh: https://docs.google.com/spreadsheets/d/1XyZ... atau ID-nya saja" className="border-amber-200 bg-white" />
                      <p className="text-xs leading-5 text-slate-500">Buka Spreadsheet tujuan, lalu salin URL lengkap atau ID dari URL. Pastikan Spreadsheet telah dibagikan kepada akun layanan sebagai <strong>Editor</strong>.</p>
                    </div>
                    <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4 text-sm text-slate-700">
                      <p className="font-semibold text-slate-900">Catatan Backup Google Sheets</p>
                      <p className="mt-1 text-xs leading-5 text-slate-600">Sistem menggunakan Google Sheets sebagai satu-satunya tujuan backup untuk menghindari batasan kuota penyimpanan akun layanan (service account) pada Google Drive pribadi.</p>
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-xs text-slate-500">Backup menyertakan data pengguna, absensi, karyawan, cuti, inventaris, tugas, aktivitas, dan chat.</div>
                      <Button type="button" onClick={() => {
                        const spreadsheetId = backupSpreadsheetId.trim();
                        if (!spreadsheetId) {
                          toast.error("Spreadsheet ID belum diisi", { description: "Masukkan Spreadsheet ID atau URL Google Sheets terlebih dahulu." });
                          setToastMsg("Masukkan Spreadsheet ID atau URL Google Sheets terlebih dahulu.");
                          window.setTimeout(() => setToastMsg(""), 4000);
                          return;
                        }
                        backupToGoogleMutation.mutate({ spreadsheetId });
                      }} disabled={backupToGoogleMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">
                        {backupToGoogleMutation.isPending ? <Spinner className="mr-2 h-4 w-4" /> : <Cloud className="mr-2 h-4 w-4" />}
                        {backupToGoogleMutation.isPending ? "Memproses backup..." : "Mulai Backup Sekarang"}
                      </Button>
                    </div>
                  {backupToGoogleMutation.isPending && <div className="flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50/80 p-4 text-sm text-blue-900" role="status" aria-live="polite">
                    <Spinner className="h-4 w-4" />
                    <span>Backup sedang diproses. Jangan tutup halaman sampai notifikasi selesai muncul.</span>
                  </div>}
                  {backupLastRun && <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-900">
                    <p className="font-semibold">Backup terakhir berhasil</p>
                    <p className="mt-1 text-xs">{backupLastRun.rowCount} baris data diproses pada {new Date(backupLastRun.generatedAt).toLocaleString("id-ID")}.</p>
                    {backupLastRun.warnings?.map((warning) => <p key={warning} className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{warning}</p>)}
                    <div className="mt-3 flex flex-wrap gap-2">{backupLastRun.destinations.map((destination) => <a key={destination.url} href={destination.url} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-medium text-emerald-800 hover:bg-emerald-100">Buka Spreadsheet</a>)}</div>
                  </div>}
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
                      setToastMsg("Export inventaris berhasil diunduh.");
                      window.setTimeout(() => setToastMsg(""), 3000);
                    }} variant="outline" className="h-10 border-amber-200 text-amber-800 hover:bg-amber-50">
                      Export Excel / CSV
                    </Button>
                    <Button type="button" onClick={() => {
                      // Generate and print comprehensive PDF Report with visual analytics, charts & tables
                      const printWindow = window.open('', '_blank');
                      if (!printWindow) {
                        alert("Popup diblokir oleh browser. Izinkan popup untuk mencetak PDF laporan.");
                        return;
                      }

                      const totalTasks = liveTasks.length;
                      const completedTasksCount = liveTasks.filter((t: any) => t.status === "Selesai").length;
                      const pendingTasksCount = liveTasks.filter((t: any) => t.status !== "Selesai").length;
                      const presentTotal = liveStaff.reduce((acc: number, s: any) => acc + (s.presentDays || 0), 0);
                      const lateTotal = liveStaff.reduce((acc: number, s: any) => acc + (s.late || 0), 0);

                      const htmlContent = `
                        <!DOCTYPE html>
                        <html lang="id">
                        <head>
                          <meta charset="UTF-8">
                          <title>Laporan Operasional & Kinerja - Puri Intergen Church Work Force</title>
                          <style>
                            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
                            body { font-family: 'Inter', sans-serif; color: #1e293b; padding: 40px; background: #fff; margin: 0; }
                            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #d97706; padding-bottom: 20px; margin-bottom: 30px; }
                            .logo-area h1 { font-size: 22px; font-weight: 700; color: #0f172a; margin: 0; }
                            .logo-area p { font-size: 12px; color: #64748b; margin: 4px 0 0 0; }
                            .meta { text-align: right; font-size: 12px; color: #475569; }
                            .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 30px; }
                            .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
                            .card h4 { font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 8px 0; letter-spacing: 0.05em; }
                            .card .value { font-size: 20px; font-weight: 700; color: #0f172a; }
                            h3 { font-size: 16px; font-weight: 600; color: #0f172a; margin-top: 30px; margin-bottom: 12px; border-left: 4px solid #d97706; padding-left: 10px; }
                            table { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 30px; font-size: 12px; }
                            th, td { border: 1px solid #e2e8f0; padding: 10px 12px; text-align: left; }
                            th { background: #f1f5f9; font-weight: 600; color: #334155; }
                            tr:nth-child(even) { background: #fcfcfc; }
                            .badge { display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 10px; font-weight: 600; background: #fef3c7; color: #92400e; }
                            .footer { margin-top: 50px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; pt: 20px; }
                            @media print { body { padding: 20px; } }
                          </style>
                        </head>
                        <body>
                          <div class="header">
                            <div class="logo-area">
                              <h1>Puri Intergen Church Work Force</h1>
                              <p>Laporan Eksekutif Kehadiran, Kinerja KPI, & Operasional Cabang</p>
                            </div>
                            <div class="meta">
                              <p><strong>Periode:</strong> ${displayedPeriod}</p>
                              <p><strong>Tanggal Cetak:</strong> ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
                            </div>
                          </div>

                          <div class="summary-grid">
                            <div class="card">
                              <h4>Total Staff Aktif</h4>
                              <div class="value">${liveStaff.length} Orang</div>
                            </div>
                            <div class="card">
                              <h4>Total Tugas</h4>
                              <div class="value">${totalTasks} Tugas (${completedTasksCount} Selesai)</div>
                            </div>
                            <div class="card">
                              <h4>Rata-Rata KPI Tim</h4>
                              <div class="value">${averageKpi} / 5.0</div>
                            </div>
                            <div class="card">
                              <h4>Total Hadir (termasuk terlambat)</h4>
                              <div class="value">${attendanceView.available ? `${presentTotal} hari-staff` : "Belum ada data"}</div>
                            </div>
                          </div>

                          <h3>Ringkasan Kinerja & Disiplin Kehadiran Staff</h3>
                          <p>${ATTENDANCE_FORMULA_DESCRIPTION}</p>
                          <table>
                            <thead>
                              <tr>
                                <th>Nama Staff</th>
                                <th>Jabatan / Divisi</th>
                                <th>Total Hari Kerja (Senin–Jumat)</th>
                                <th>Total Hadir (termasuk terlambat)</th>
                                <th>Tepat Waktu</th>
                                <th>Terlambat (hari)</th>
                                <th>Tidak Hadir</th>
                                <th>Kehadiran %</th>
                                <th>Disiplin Hadir %</th>
                              </tr>
                            </thead>
                            <tbody>
                              ${liveStaff.map((s: any) => `
                                <tr>
                                  <td><strong>${s.name}</strong>${s.datasetAvailable && !s.attendanceMatched ? "<br><small>Data absensi belum terpetakan; 0% bukan konfirmasi tidak hadir.</small>" : ""}</td>
                                  <td>${s.role}</td>
                                  <td>${s.datasetAvailable ? `${s.totalDays} hari` : "—"}</td>
                                  <td style="color: #047857; font-weight: 600;">${s.datasetAvailable ? `${s.presentDays} hari` : "—"}</td>
                                  <td>${s.datasetAvailable ? `${s.onTimeDays} hari` : "—"}</td>
                                  <td style="color: #b45309; font-weight: 600;">${s.datasetAvailable ? `${s.lateDays} hari` : "—"}</td>
                                  <td>${s.datasetAvailable && s.attendanceMatched ? `${s.absentDays} hari` : "Belum terverifikasi"}</td>
                                  <td>${s.attendancePercent}</td>
                                  <td><strong>${s.attendance}</strong></td>
                                </tr>
                              `).join("")}
                            </tbody>
                          </table>

                          <h3>Ringkasan Daftar Tugas & Status</h3>
                          <table>
                            <thead>
                              <tr>
                                <th>Judul Tugas</th>
                                <th>Staff Penanggung Jawab</th>
                                <th>Deadline</th>
                                <th>Status</th>
                                <th>Skor KPI</th>
                              </tr>
                            </thead>
                            <tbody>
                              ${liveTasks.slice(0, 25).map((t: any) => `
                                <tr>
                                  <td>${t.title}</td>
                                  <td>${t.staffName}</td>
                                  <td>${t.dueDate}</td>
                                  <td><span class="badge">${t.status}</span></td>
                                  <td>${t.kpiScore || "Belum Dinilai"}</td>
                                </tr>
                              `).join("")}
                            </tbody>
                          </table>

                          <div class="footer">
                            <p>Dokumen ini digenerasi secara otomatis oleh Sistem Operasional Puri Intergen Church Work Force pada ${new Date().toLocaleString("id-ID")}.</p>
                          </div>

                          <script>
                            window.onload = function() {
                              window.print();
                            }
                          </script>
                        </body>
                        </html>
                      `;

                      printWindow.document.write(htmlContent);
                      printWindow.document.close();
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
                              <Button type="button" size="sm" variant="outline" onClick={() => setSelectedInvHistoryItem(item)} className="border-amber-200 text-xs text-amber-800 hover:bg-amber-50">Catatan & Riwayat</Button>
                              <Button type="button" size="sm" variant="outline" onClick={() => setEditingInv(item)} className="border-amber-200 text-xs text-amber-800 hover:bg-amber-50">Edit</Button>
                              <Button type="button" size="sm" variant="outline" onClick={() => {
                                if (isLiveAdmin) deleteInventoryMutation.mutate({ id: item.id });
                                else {
                                  setDemoInventory(demoInventory.filter(i => i.id !== item.id));
                                  setToastMsg("Barang dihapus.");
                                  window.setTimeout(() => setToastMsg(""), 3000);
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

          {activeNav === "Kalender Bulanan" && (() => {
            const rawTasks: any = tasksQuery.data ?? [];
            const staffList = taskStaffOptions;

            const filteredWorkloadTasks = rawTasks.filter((t: any) => {
              if (calendarStaffFilter !== "Semua" && !taskMatchesOfficialStaff(t, calendarStaffFilter, visibleStaffProfiles)) return false;
              if (calendarStatusFilter !== "Semua" && !matchesAdminTaskStatusFilter(t, calendarStatusFilter)) return false;
              return true;
            });

            const today = new Date();
            const year = today.getFullYear();
            const month = today.getMonth();
            const firstDayIndex = new Date(year, month, 1).getDay();
            const totalDays = new Date(year, month + 1, 0).getDate();
            const monthName = today.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

            const days = [];
            for (let i = 0; i < firstDayIndex; i++) {
              days.push(null);
            }
            for (let d = 1; d <= totalDays; d++) {
              const mm = String(month + 1).padStart(2, "0");
              const dd = String(d).padStart(2, "0");
              days.push(`${year}-${mm}-${dd}`);
            }

            const selectedDateTasks = selectedCalendarDate ? filteredWorkloadTasks.filter((t: any) => t.dueDate === selectedCalendarDate) : [];

            return (
              <section className="space-y-6">
                <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                  <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="text-lg">Kalender Bulanan Beban Kerja Staff</CardTitle>
                      <p className="mt-1 text-xs text-slate-500">Melihat secara langsung jadwal dan kesibukan setiap staff pada bulan {monthName}. Tanggal padat vs tanggal kosong.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <select value={calendarStaffFilter} onChange={(e) => setCalendarStaffFilter(e.target.value)} className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-amber-400">
                        <option value="Semua">Semua Staff</option>
                        {staffList.map((sName) => <option key={sName} value={sName}>{sName}</option>)}
                      </select>
                      <select value={calendarStatusFilter} onChange={(e) => setCalendarStatusFilter(e.target.value)} className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-amber-400">
                        <option value="Semua">Semua Status</option>
                        <option value="Dalam Proses">Dalam Proses</option>
                        <option value="Submit Done">Submit Done</option>
                        <option value="Selesai">Selesai</option>
                        <option value="Tertunda">Tertunda</option>
                      </select>
                      <Badge className="border-amber-200 bg-amber-50 text-amber-800">{filteredWorkloadTasks.length} Tugas</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      <div className="text-rose-600">Min</div>
                      <div>Sen</div>
                      <div>Sel</div>
                      <div>Rab</div>
                      <div>Kam</div>
                      <div>Jum</div>
                      <div>Sab</div>
                    </div>
                    <div className="grid grid-cols-7 gap-2">
                      {days.map((dateStr, idx) => {
                        if (!dateStr) {
                          return <div key={`empty-${idx}`} className="h-28 rounded-xl bg-slate-50/50 border border-slate-100/50" />;
                        }
                        const dayTasks = filteredWorkloadTasks.filter((t: any) => t.dueDate === dateStr);
                        const isSelected = selectedCalendarDate === dateStr;
                        const dayNum = dateStr.split("-")[2];
                        const isBusy = dayTasks.length >= 3;
                        const isMedium = dayTasks.length > 0 && dayTasks.length < 3;

                        return (
                          <div
                            key={dateStr}
                            onClick={() => setSelectedCalendarDate(dateStr)}
                            className={`h-32 rounded-xl border p-2 flex flex-col justify-between transition cursor-pointer overflow-y-auto ${
                              isSelected ? "border-amber-500 bg-amber-50/70 shadow-md ring-2 ring-amber-400/30" : isBusy ? "border-rose-300 bg-rose-50/40 hover:border-rose-400" : isMedium ? "border-amber-200 bg-amber-50/30 hover:border-amber-300" : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className={`text-xs font-bold ${Number(dayNum) === today.getDate() ? "bg-amber-600 text-white rounded-full w-6 h-6 flex items-center justify-center shadow" : "text-slate-700"}`}>
                                {Number(dayNum)}
                              </span>
                              {dayTasks.length > 0 ? (
                                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${isBusy ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"}`}>
                                  {dayTasks.length} tugas {isBusy ? "(Padat)" : ""}
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-300">Kosong</span>
                              )}
                            </div>
                            <div className="space-y-1 mt-1 flex-1 overflow-y-auto">
                              {dayTasks.slice(0, 2).map((t: any) => (
                                <div key={t.id} className="rounded bg-white/90 border border-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-800 truncate" title={`${t.staffName}: ${t.title}`}>
                                  <strong className="text-amber-800">{t.staffName.split(" ")[0]}</strong>: {t.title}
                                </div>
                              ))}
                              {dayTasks.length > 2 && (
                                <span className="text-[10px] text-slate-500 font-medium">+ {dayTasks.length - 2} tugas lainnya</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                {selectedCalendarDate && (
                  <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                    <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100">
                      <div>
                        <CardTitle className="text-base">Detail Pekerjaan Staff — {selectedCalendarDate}</CardTitle>
                        <p className="mt-0.5 text-xs text-slate-500">Daftar tugas dengan deadline pada tanggal terpilih.</p>
                      </div>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedCalendarDate(null)} className="text-slate-500 hover:bg-slate-100">
                        Tutup Detail
                      </Button>
                    </CardHeader>
                    <CardContent className="p-6">
                      {selectedDateTasks.length === 0 ? (
                        <div className="py-8 text-center text-sm text-slate-500">Tidak ada tugas dengan deadline pada tanggal ini (Tanggal Kosong).</div>
                      ) : (
                        <div className="space-y-4">
                          {selectedDateTasks.map((t: any) => (
                            <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <Badge className="border-amber-200 bg-amber-50 text-amber-800 text-xs">{t.staffName}</Badge>
                                  <Badge className="border-slate-200 bg-slate-50 text-slate-700 text-xs">{t.status}</Badge>
                                </div>
                                <p className="text-sm font-semibold text-slate-900">{t.title}</p>
                                <p className="text-xs text-slate-500">{t.description || "Tidak ada deskripsi."}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-[10px] uppercase tracking-wider text-slate-400">Prioritas</p>
                                <p className="text-xs font-semibold text-slate-800">{t.priority ?? "Sedang"}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </section>
            );
          })()}

          {((activeNav === "Reminder H-1") || (activeNav === "Pemesanan Ruangan" && showBookingReminder)) && (() => {
            const rawBookings: any = roomBookingsQuery.data;
            const bookings = (Array.isArray(rawBookings) ? rawBookings : (rawBookings?.bookings ?? [])).filter((b: any) => b.status === "Disetujui");
            const dateKey = (date: Date) => {
              const year = date.getFullYear();
              const month = String(date.getMonth() + 1).padStart(2, "0");
              const day = String(date.getDate()).padStart(2, "0");
              return `${year}-${month}-${day}`;
            };
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            const tomorrowKey = dateKey(tomorrow);
            const upcomingBookings = bookings
              .filter((booking: any) => booking.eventDate >= dateKey(today))
              .sort((a: any, b: any) => `${a.eventDate} ${a.startTime}`.localeCompare(`${b.eventDate} ${b.startTime}`));

            return (
              <section className="space-y-5">
                <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                  <CardHeader className="border-b border-slate-100">
                    <CardTitle className="flex items-center gap-2 text-base"><BellRing className="h-4 w-4 text-amber-700" />Reminder Otomatis H-1</CardTitle>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Sistem memeriksa booking berstatus Disetujui setiap hari dan mengirim pengingat Telegram satu hari sebelum kegiatan. Hanya booking yang memiliki ID Telegram yang dapat menerima pesan.</p>
                  </CardHeader>
                  <CardContent className="p-5">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-4"><p className="text-xs text-slate-500">Jadwal besok</p><p className="mt-1 text-2xl font-semibold text-slate-950">{bookings.filter((booking: any) => booking.eventDate === tomorrowKey).length}</p></div>
                      <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-4"><p className="text-xs text-slate-500">Siap menerima Telegram</p><p className="mt-1 text-2xl font-semibold text-slate-950">{bookings.filter((booking: any) => booking.eventDate === tomorrowKey && Boolean(booking.telegramId?.trim())).length}</p></div>
                      <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4"><p className="text-xs text-slate-500">Sudah dikirim</p><p className="mt-1 text-2xl font-semibold text-slate-950">{bookings.filter((booking: any) => booking.eventDate === tomorrowKey && booking.reminderSentAt).length}</p></div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                  <CardHeader className="flex flex-col gap-2 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                    <div><CardTitle className="text-base">Jadwal Kegiatan Mendatang</CardTitle><p className="mt-1 text-xs text-slate-500">Nama kegiatan ditampilkan sebagai identitas utama; data peminjam tidak ditampilkan di daftar ini.</p></div>
                    <Button type="button" variant="outline" size="sm" onClick={() => roomBookingsQuery.refetch()} disabled={roomBookingsQuery.isFetching} className="border-amber-200 text-amber-800 hover:bg-amber-50">{roomBookingsQuery.isFetching ? "Memuat..." : "Muat ulang"}</Button>
                  </CardHeader>
                  <CardContent className="p-5">
                    {roomBookingsQuery.isLoading ? <p className="py-8 text-center text-sm text-slate-500">Memuat jadwal...</p> : upcomingBookings.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">Belum ada jadwal kegiatan mendatang yang disetujui.</p> : <div className="space-y-3">{upcomingBookings.map((booking: any) => { const isTomorrow = booking.eventDate === tomorrowKey; const hasTelegram = Boolean(booking.telegramId?.trim()); const title = getRoomBookingEventLabel(booking.eventTitle, booking.eventPurpose); const details = getRoomBookingDetails(booking.eventDetails, booking.eventPurpose, booking.eventTitle); return <div key={booking.id} className={`rounded-xl border p-4 ${isTomorrow ? "border-amber-300 bg-amber-50/50" : "border-slate-200 bg-white"}`}><div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div><div className="flex flex-wrap items-center gap-2"><Badge className="border-amber-200 bg-amber-50 text-amber-800">{booking.eventDate}</Badge>{isTomorrow && <Badge className="border-amber-300 bg-amber-600 text-white">H-1</Badge>}<span className="text-xs text-slate-500">{booking.startTime}–{booking.endTime}</span></div><p className="mt-2 font-semibold text-slate-900">{title}</p>{details && <p className="mt-1 text-xs text-slate-500">{details}</p>}<div className="mt-1 flex flex-wrap gap-1.5">{(booking.rooms ?? []).map((room: any) => <Badge key={room.id} variant="outline" className="border-slate-200 bg-white text-xs text-slate-700">{room.roomName} ({room.branch})</Badge>)}</div></div><div className="text-left lg:text-right"><p className={`text-xs font-semibold ${booking.reminderSentAt ? "text-emerald-700" : hasTelegram ? "text-amber-700" : "text-slate-500"}`}>{getRoomBookingReminderLabel({ reminderSentAt: booking.reminderSentAt, hasTelegram })}</p><p className="mt-1 text-xs text-slate-400">{booking.bookingCode}</p></div></div></div>; })}</div>}
                  </CardContent>
                </Card>
              </section>
            );
          })()}

          {activeNav === "Pemesanan Ruangan" && (
            <section className="flex flex-col space-y-5">
              <Card className="order-2 border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">Katalog Ruangan</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Katalog disembunyikan agar fokus utama tetap pada permohonan booking yang perlu direspons.</p>
                  </div>
                  <Button type="button" variant="outline" onClick={() => setRoomCatalogOpen((open) => !open)} className="border-amber-200 text-amber-800 hover:bg-amber-50">
                    <ChevronDown className={`mr-2 h-4 w-4 transition-transform ${roomCatalogOpen ? "rotate-180" : ""}`} />
                    {roomCatalogOpen ? "Tutup Katalog" : "Kelola Katalog Ruangan"}
                  </Button>
                </CardHeader>
                {roomCatalogOpen && (
                  <div className="border-t border-slate-100">
                    <div className="flex flex-col gap-3 border-b border-slate-100 bg-amber-50/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">Daftar ruangan dan kapasitas</p>
                        <p className="text-xs text-slate-500">Tambah, edit, atau hapus katalog tanpa mengubah riwayat booking.</p>
                      </div>
                      <Button type="button" onClick={() => { setEditingRoom(null); setRoomForm({ roomName: "", branch: "Puri", capacity: "", description: "" }); setRoomFormOpen((open) => !open); }} className="bg-[#17233d] text-white hover:bg-[#27375c]">
                        {roomFormOpen ? "Tutup Form" : "Tambah Ruangan"}
                      </Button>
                    </div>
                {roomFormOpen && (
                  <CardContent className="border-b border-slate-100 bg-amber-50/30 p-5">
                    <form
                      id="room-catalog-form"
                      className="grid gap-4 md:grid-cols-2 xl:grid-cols-5"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const capacity = Number(roomForm.capacity);
                        if (!roomForm.roomName.trim() || !Number.isInteger(capacity) || capacity < 1) {
                          setToastMsg("Nama ruangan dan kapasitas minimal 1 wajib diisi.");
                          window.setTimeout(() => setToastMsg(""), 3500);
                          return;
                        }
                        const payload = { roomName: roomForm.roomName.trim(), branch: roomForm.branch, capacity, description: roomForm.description.trim() || undefined };
                        if (isLiveAdmin) {
                          if (editingRoom) updateRoomMutation.mutate({ id: editingRoom.id, ...payload });
                          else createRoomMutation.mutate(payload);
                        } else {
                          if (editingRoom) {
                            setDemoRoomCatalog((rooms) => rooms.map((room) => room.id === editingRoom.id ? { ...room, ...payload } : room));
                          } else {
                            setDemoRoomCatalog((rooms) => [...rooms, { id: Date.now(), ...payload, description: payload.description || "" }]);
                          }
                          setToastMsg(editingRoom ? "Ruangan diperbarui." : "Ruangan ditambahkan.");
                          window.setTimeout(() => setToastMsg(""), 3000);
                          resetRoomForm();
                        }
                      }}
                    >
                      <div className="xl:col-span-2">
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">Nama ruangan</label>
                        <input value={roomForm.roomName} onChange={(event) => setRoomForm((current) => ({ ...current, roomName: event.target.value }))} placeholder="Contoh: Ruang Konseling Puri" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400" />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">Cabang</label>
                        <select value={roomForm.branch} onChange={(event) => setRoomForm((current) => ({ ...current, branch: event.target.value as "Puri" | "HOB" | "LOT" }))} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400">
                          <option value="Puri">Puri</option><option value="HOB">HOB</option><option value="LOT">LOT</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">Kapasitas orang</label>
                        <input type="number" min="1" value={roomForm.capacity} onChange={(event) => setRoomForm((current) => ({ ...current, capacity: event.target.value }))} placeholder="20" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400" />
                      </div>
                      <div className="md:col-span-2 xl:col-span-5">
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">Keterangan (opsional)</label>
                        <input value={roomForm.description} onChange={(event) => setRoomForm((current) => ({ ...current, description: event.target.value }))} placeholder="Contoh: tersedia proyektor dan kursi lipat" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400" />
                      </div>
                      <div className="flex items-center gap-2 md:col-span-2 xl:col-span-5">
                        <Button type="submit" disabled={createRoomMutation.isPending || updateRoomMutation.isPending} className="bg-amber-600 text-white hover:bg-amber-700">{editingRoom ? "Simpan Perubahan" : "Simpan Ruangan"}</Button>
                        <Button type="button" variant="outline" onClick={resetRoomForm} className="border-slate-200 text-slate-600">Batal</Button>
                      </div>
                    </form>
                  </CardContent>
                )}
                <CardContent className="overflow-x-auto p-0">
                  <table className="w-full min-w-[720px] text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400"><tr><th className="px-5 py-4 font-medium">Ruangan</th><th className="px-5 py-4 font-medium">Cabang</th><th className="px-5 py-4 font-medium">Kapasitas</th><th className="px-5 py-4 font-medium">Keterangan</th><th className="px-5 py-4 text-right font-medium">Aksi</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {(isLiveAdmin ? (roomCatalogsQuery.data ?? []) : demoRoomCatalog).map((room: any) => (
                        <tr key={room.id} className="hover:bg-amber-50/30">
                          <td className="px-5 py-4 font-medium text-slate-900">{room.roomName}</td>
                          <td className="px-5 py-4"><Badge className="border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50">{room.branch}</Badge></td>
                          <td className="px-5 py-4 text-slate-700">{room.capacity} orang</td>
                          <td className="px-5 py-4 text-xs text-slate-500">{room.description || "—"}</td>
                          <td className="px-5 py-4 text-right"><div className="flex justify-end gap-2">
                            <Button type="button" size="sm" variant="outline" onClick={() => { setEditingRoom(room); setRoomForm({ roomName: room.roomName, branch: room.branch, capacity: String(room.capacity), description: room.description || "" }); setRoomCatalogOpen(true); setRoomFormOpen(true); window.setTimeout(() => document.getElementById("room-catalog-form")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0); }} className="border-amber-200 text-xs text-amber-800 hover:bg-amber-50">Edit</Button>
                            <Button type="button" size="sm" variant="outline" onClick={() => { if (!window.confirm(`Hapus ${room.roomName} dari katalog? Riwayat booking tetap dipertahankan.`)) return; if (isLiveAdmin) deleteRoomMutation.mutate({ id: room.id }); else { setDemoRoomCatalog((rooms) => rooms.filter((item) => item.id !== room.id)); setToastMsg("Ruangan dihapus."); window.setTimeout(() => setToastMsg(""), 3000); } }} className="border-rose-200 text-xs text-rose-700 hover:bg-rose-50">Hapus</Button>
                          </div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
                  </div>
                )}
              </Card>

              <Card className="order-1 border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">Kelola Pemesanan Ruangan Gereja</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Persetujuan atau penolakan pengajuan peminjaman ruangan dari publik / jemaat.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2"><Button type="button" variant="outline" size="sm" onClick={() => { const next = !showDuplicateCheck; setShowDuplicateCheck(next); setBookingDuplicateFilter(next); }} className={showDuplicateCheck ? "border-rose-300 bg-rose-50 text-xs text-rose-800 hover:bg-rose-100" : "border-rose-200 text-xs text-rose-700 hover:bg-rose-50"}><AlertTriangle className="mr-1.5 h-3.5 w-3.5" />{showDuplicateCheck ? "Tutup Cek Double" : "Cek Booking Double"}<span className="ml-1 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px]">{duplicateRoomBookingIds.size}</span></Button><Button type="button" variant="outline" size="sm" onClick={() => setShowBookingReminder((open) => !open)} className="border-amber-200 text-xs text-amber-800 hover:bg-amber-50"><BellRing className="mr-1.5 h-3.5 w-3.5" />{showBookingReminder ? "Tutup Reminder" : "Reminder H-1"}</Button><Button type="button" variant="outline" size="sm" onClick={() => roomBookingsQuery.refetch()} disabled={roomBookingsQuery.isFetching} className="border-amber-200 text-amber-800 hover:bg-amber-50">{roomBookingsQuery.isFetching ? "Memuat..." : "Muat ulang"}</Button></div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="p-4 sm:p-5">
                    <RoomAvailabilitySearch rooms={(roomCatalogsQuery.data ?? []) as any[]} bookings={(roomBookingsQuery.data ?? []) as any[]} />
                  </div>
                  {showDuplicateCheck && <div className="border-b border-rose-100 bg-rose-50/50 p-4 sm:p-5"><div className="mb-3 flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-sm font-bold text-rose-950">Hasil Cek Booking Double</h3><p className="mt-1 text-xs leading-5 text-rose-800">Sistem mengelompokkan booking yang memakai ruangan sama pada tanggal dan waktu yang bertabrakan. Booking ditolak tetap ditampilkan sebagai riwayat pembanding.</p></div><Badge className="border-rose-200 bg-white text-rose-800">{roomBookingConflictGroups.length} kelompok</Badge></div>{roomBookingConflictGroups.length === 0 ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">Tidak ditemukan booking double pada data yang sedang tersimpan.</div> : <div className="space-y-3">{roomBookingConflictGroups.map((group) => <div key={group.key} className="rounded-xl border border-rose-200 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-sm font-bold text-slate-900">{group.roomNames.join(", ") || "Ruangan tidak terbaca"}</div><div className="mt-1 text-xs text-slate-500">{group.eventDate} · {group.startTime}–{group.endTime}</div></div><Badge className="border-rose-200 bg-rose-50 text-rose-700">{group.bookings.length} pemesanan</Badge></div><div className="mt-3 grid gap-2 md:grid-cols-3">{(["Disetujui", "Pending", "Ditolak"] as const).map((status) => <div key={status} className="rounded-lg border border-slate-100 bg-slate-50 p-3"><div className="mb-2 flex items-center justify-between"><span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{status}</span><span className="text-xs font-bold text-slate-700">{group.bookings.filter((booking) => booking.status === status).length}</span></div><div className="space-y-1">{group.bookings.filter((booking) => booking.status === status).map((booking) => <div key={booking.id} className="text-xs text-slate-700"><span className="font-mono font-semibold text-amber-800">{booking.bookingCode || `#${booking.id}`}</span> · {booking.applicantName || "Pemohon tidak diketahui"}</div>)}{group.bookings.every((booking) => booking.status !== status) && <div className="text-xs text-slate-400">Tidak ada</div>}</div></div>)}</div></div>)}</div>}</div>}
                  <div className="border-b border-slate-100 bg-amber-50/30 p-4 sm:p-5">
                    <div className="mb-4 grid gap-2 sm:grid-cols-3">
                      {([['Perlu tindakan', roomBookingCounts.pending, 'Pengajuan Pending yang belum disetujui atau ditolak'], ['Sudah ditindak', roomBookingCounts.processed, 'Pengajuan yang sudah disetujui, ditolak, atau dibatalkan'], ['Semua', roomBookingCounts.total, 'Seluruh riwayat pemesanan']] as const).map(([value, count, description]) => (
                        <button key={value} type="button" onClick={() => { setBookingQueueFilter(value); setBookingStatusFilter("Semua status"); }} className={`rounded-xl border p-3 text-left transition ${bookingQueueFilter === value ? "border-amber-400 bg-white shadow-sm" : "border-slate-200 bg-white/70 hover:border-amber-200"}`}>
                          <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-700">{value}</span><span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{count}</span></div>
                          <p className="mt-1 text-[11px] leading-4 text-slate-500">{description}</p>
                        </button>
                      ))}
                    </div>
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                      <div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Status</label><select value={bookingStatusFilter} onChange={(event) => setBookingStatusFilter(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-amber-400"><option>Semua status</option><option>Pending</option><option>Disetujui</option><option>Ditolak</option><option>Batal</option></select></div>
                      <div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Ruangan</label><select value={bookingRoomFilter} onChange={(event) => setBookingRoomFilter(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-amber-400"><option value="">Semua ruangan</option>{(roomCatalogsQuery.data ?? []).map((room: any) => <option key={room.id} value={String(room.id)}>{room.roomName} ({room.branch})</option>)}</select></div>
                      <div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Tanggal kegiatan</label><input type="date" value={bookingDateFilter} onChange={(event) => setBookingDateFilter(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-amber-400" /></div>
                      <div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Urutkan</label><select value={bookingSort} onChange={(event) => setBookingSort(event.target.value as RoomBookingSort)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-amber-400"><option>Terbaru masuk</option><option>Tanggal terdekat</option><option>Tanggal terjauh</option></select></div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"><span>Menampilkan {visibleRoomBookings.length} dari {roomBookingCounts.total} pemesanan{duplicateRoomBookingIds.size > 0 ? ` · ${duplicateRoomBookingIds.size} terdeteksi double/bentrok` : " · tidak ada double aktif"}.</span>{(bookingStatusFilter !== "Semua status" || bookingRoomFilter || bookingDateFilter || bookingQueueFilter !== "Perlu tindakan" || bookingDuplicateFilter) && <button type="button" onClick={() => { setBookingQueueFilter("Perlu tindakan"); setBookingStatusFilter("Semua status"); setBookingRoomFilter(""); setBookingDateFilter(""); setBookingSort("Terbaru masuk"); setBookingDuplicateFilter(false); setShowDuplicateCheck(false); }} className="font-semibold text-amber-800 hover:text-amber-950">Reset filter</button>}</div>
                  </div>
                  <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px] text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.12em] text-slate-400">
                      <tr>
                        <th className="px-5 py-4 font-medium">Kode & Pemohon</th>
                        <th className="px-5 py-4 font-medium">Ruangan Dipinjam</th>
                        <th className="px-5 py-4 font-medium">Jadwal Kegiatan</th>
                        <th className="px-5 py-4 font-medium">Keperluan</th>
                        <th className="px-5 py-4 font-medium">Status</th>
                        <th className="px-5 py-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {roomBookingsQuery.isLoading && <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">Memuat pengajuan booking dari database...</td></tr>}
                      {roomBookingsQuery.isError && <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-rose-700">Gagal memuat booking: {roomBookingsQuery.error?.message || "Periksa sesi Admin dan koneksi database."}</td></tr>}
                      {!roomBookingsQuery.isLoading && !roomBookingsQuery.isError && (roomBookingsQuery.data ?? []).length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">Belum ada pengajuan booking tersimpan pada database ini.</td></tr>}
                      {visibleRoomBookings.map((b: any) => (
                        <tr key={b.id} className="hover:bg-amber-50/30">
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap items-center gap-2"><div className="font-mono font-bold text-amber-800">{b.bookingCode}</div>{duplicateRoomBookingIds.has(b.id) && <Badge className="border-rose-200 bg-rose-50 text-[10px] text-rose-700">Perlu cek double</Badge>}</div>
                            <div className="font-medium text-slate-900 mt-0.5">{b.applicantName}</div>
                            <div className="text-xs text-slate-500">{b.organization || "Pribadi"} · {b.applicantPhone}</div>
                            {b.telegramId && <div className="text-xs text-sky-700">Telegram: {b.telegramId}</div>}
                          </td>
                          <td className="px-5 py-4">
                            <div className="space-y-1">
                              {b.rooms?.map((r: any, idx: number) => (
                                <Badge key={idx} variant="outline" className="border-amber-200 bg-amber-50/50 text-xs text-amber-900 mr-1">
                                  {r.roomName} ({r.branch})
                                </Badge>
                              ))}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-700">
                            <div className="font-semibold">{b.eventDate}</div>
                            <div className="text-slate-500">{b.startTime} - {b.endTime}</div>
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-600 max-w-xs"><div className="font-medium text-slate-800">{getRoomBookingEventLabel(b.eventTitle, b.eventPurpose)}</div>{getRoomBookingDetails(b.eventDetails, b.eventPurpose, b.eventTitle) && <div className="mt-1 text-slate-500">{getRoomBookingDetails(b.eventDetails, b.eventPurpose, b.eventTitle)}</div>}</td>
                          <td className="px-5 py-4">
                            <Badge className={b.status === "Disetujui" ? "bg-emerald-600 text-white" : b.status === "Ditolak" ? "bg-red-600 text-white" : b.status === "Batal" ? "bg-slate-700 text-white" : "bg-amber-500 text-white"}>
                              {b.status === "Batal" ? "Batal" : b.status}
                            </Badge>
                            {b.adminNotes && <p className="mt-2 max-w-[220px] text-xs text-slate-500">Catatan: {b.adminNotes}</p>}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              {b.status === "Pending" ? (
                                <>
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      if (isLiveAdmin) {
                                        updateRoomBookingMutation.mutate({ bookingId: b.id, status: "Disetujui", adminNotes: "Disetujui oleh Admin." });
                                      } else {
                                        setToastMsg("Pemesanan disetujui (demo).");
                                        window.setTimeout(() => setToastMsg(""), 3000);
                                      }
                                    }}
                                    className="bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                                  >
                                    Setujui
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      if (isLiveAdmin) {
                                        updateRoomBookingMutation.mutate({ bookingId: b.id, status: "Ditolak", adminNotes: "Mohon maaf, ruangan telah terpakai pada waktu tersebut." });
                                      } else {
                                        setToastMsg("Pemesanan ditolak (demo).");
                                        window.setTimeout(() => setToastMsg(""), 3000);
                                      }
                                    }}
                                    className="border-red-200 text-xs text-red-700 hover:bg-red-50"
                                  >
                                    Tolak
                                  </Button>
                                </>
                              ) : null}
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingBooking(b);
                                  const initialReplacements = (b.rooms ?? []).map((room: any) => ({
                                    originalRoomId: Number(room.roomId),
                                    originalRoomName: room.roomName,
                                    branch: room.branch,
                                    newRoomId: Number(room.roomId),
                                  }));
                                  setBookingEditForm({
                                    roomReplacements: initialReplacements,
                                    eventDate: b.eventDate,
                                    startTime: b.startTime,
                                    endTime: b.endTime,
                                    adminNotes: b.adminNotes || "",
                                  });
                                }}
                                className="border-amber-200 text-xs text-amber-800 hover:bg-amber-50"
                              >
                                Edit Ruangan & Jadwal
                              </Button>
                              {b.status !== "Batal" && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    const reason = window.prompt("Catatan pembatalan booking:", "Dibatalkan oleh Admin.");
                                    if (reason === null) return;
                                    if (isLiveAdmin) {
                                      updateRoomBookingMutation.mutate({ bookingId: b.id, status: "Batal", adminNotes: reason.trim() || "Dibatalkan oleh Admin." });
                                    } else {
                                      setToastMsg("Pemesanan dibatalkan (demo).");
                                      window.setTimeout(() => setToastMsg(""), 3000);
                                    }
                                  }}
                                  className="border-slate-300 text-xs text-slate-700 hover:bg-slate-100"
                                >
                                  Batal
                                </Button>
                              )}
                              {isLiveAdmin && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={deleteRoomBookingMutation.isPending}
                                  onClick={() => {
                                    const confirmed = window.confirm(`Hapus booking ${b.bookingCode} milik ${b.applicantName}? Tindakan ini tidak dapat dibatalkan.`);
                                    if (!confirmed) return;
                                    deleteRoomBookingMutation.mutate({ bookingId: Number(b.id) });
                                  }}
                                  className="border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                                >
                                  {deleteRoomBookingMutation.isPending ? "Menghapus…" : "Hapus"}
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

          {activeNav === "Kategori & Subkategori" && (() => {
            const categories = taskCategoriesQuery.data ?? [];
            const mainCategories = categories.filter((category: any) => !category.subCategoryName);
            const subCategories = categories.filter((category: any) => Boolean(category.subCategoryName));
            return (
              <section className="space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="mb-1 text-sm font-medium text-amber-700">Pengaturan Tugas</p>
                    <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Kategori & Subkategori</h2>
                    <p className="mt-2 text-sm text-slate-500">Kelola struktur pilihan tugas dari satu halaman yang ringkas.</p>
                  </div>
                  <Badge className="w-fit border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50">{mainCategories.length} kategori · {subCategories.length} subkategori · {(departmentsQuery.data ?? []).length} bagian</Badge>
                </div>
                <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
                  <Card className="border-amber-100/95 bg-white/95 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                    <CardHeader className="border-b border-slate-100 pb-4"><CardTitle className="text-base">Kategori utama</CardTitle><p className="mt-1 text-xs text-slate-500">Tambahkan bidang besar yang akan dipakai saat membuat tugas.</p></CardHeader>
                    <CardContent className="space-y-4 pt-5">
                      <form onSubmit={(event) => { event.preventDefault(); if (categoryNameInput.trim()) addMainCategoryMutation.mutate({ categoryName: categoryNameInput.trim() }); }} className="flex flex-col gap-3 sm:flex-row">
                        <Input value={categoryNameInput} onChange={(event) => setCategoryNameInput(event.target.value)} placeholder="Contoh: Komunikasi & Administrasi" required />
                        <Button type="submit" disabled={addMainCategoryMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{addMainCategoryMutation.isPending ? "Menyimpan..." : "Tambah"}</Button>
                      </form>
                      <div className="space-y-2">
                        {mainCategories.length === 0 ? <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">Belum ada kategori utama.</p> : mainCategories.map((category: any) => <div key={category.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-3"><span className="text-sm font-medium text-slate-800">{category.categoryName}</span><Button type="button" size="sm" variant="outline" onClick={() => deleteTaskCategoryMutation.mutate({ id: category.id })} disabled={deleteTaskCategoryMutation.isPending} className="border-rose-200 text-rose-700 hover:bg-rose-50">Hapus</Button></div>)}
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-amber-100/95 bg-white/95 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                    <CardHeader className="border-b border-slate-100 pb-4"><CardTitle className="text-base">Subkategori</CardTitle><p className="mt-1 text-xs text-slate-500">Pilih kategori utama, lalu tambahkan subkategori di bawahnya.</p></CardHeader>
                    <CardContent className="space-y-4 pt-5">
                      <form onSubmit={(event) => { event.preventDefault(); if (subCategoryParent && subCategoryNameInput.trim()) addSubCategoryMutation.mutate({ categoryName: subCategoryParent, subCategoryName: subCategoryNameInput.trim() }); }} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                        <div className="space-y-2"><Label>Kategori utama</Label><select value={subCategoryParent} onChange={(event) => setSubCategoryParent(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">Pilih kategori utama</option>{mainCategories.map((category: any) => <option key={category.id} value={category.categoryName}>{category.categoryName}</option>)}</select></div>
                        <div className="space-y-2"><Label>Nama subkategori</Label><Input value={subCategoryNameInput} onChange={(event) => setSubCategoryNameInput(event.target.value)} placeholder="Contoh: Surat Menyurat" required /></div>
                        <Button type="submit" disabled={!subCategoryParent || addSubCategoryMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{addSubCategoryMutation.isPending ? "Menyimpan..." : "Tambah"}</Button>
                      </form>
                      <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
                        {subCategories.length === 0 ? <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">Belum ada subkategori.</p> : subCategories.map((category: any) => <div key={category.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-3 py-3"><div className="min-w-0"><p className="truncate text-xs text-slate-400">{category.categoryName}</p><p className="truncate text-sm font-medium text-slate-800">{category.subCategoryName}</p></div><Button type="button" size="sm" variant="outline" onClick={() => deleteTaskCategoryMutation.mutate({ id: category.id })} disabled={deleteTaskCategoryMutation.isPending} className="shrink-0 border-rose-200 text-rose-700 hover:bg-rose-50">Hapus</Button></div>)}
                      </div>
                    </CardContent>
                  </Card>
                </div>
                <Card className="border-violet-100/95 bg-white/95 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                  <CardHeader className="border-b border-slate-100 pb-4">
                    <CardTitle className="text-base">Bagian / Bidang</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Tambahkan Bagian untuk mengarahkan tugas dan review kepada atasan sesuai bidangnya.</p>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-5">
                    <form onSubmit={(event) => { event.preventDefault(); if (departmentNameInput.trim()) addDepartmentMutation.mutate({ name: departmentNameInput.trim() }); }} className="flex flex-col gap-3 sm:flex-row">
                      <Input value={departmentNameInput} onChange={(event) => setDepartmentNameInput(event.target.value)} placeholder="Contoh: Finance, Multimedia, Sekretariat" required />
                      <Button type="submit" disabled={addDepartmentMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{addDepartmentMutation.isPending ? "Menyimpan..." : "Tambah Bagian"}</Button>
                    </form>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {(departmentsQuery.data ?? []).length === 0 ? <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500 sm:col-span-2 lg:col-span-3">Belum ada Bagian. Tambahkan Bagian pertama untuk mulai mengatur reviewer.</p> : (departmentsQuery.data ?? []).map((department: any) => <div key={department.id} className="flex items-center justify-between gap-3 rounded-xl border border-violet-100 bg-violet-50/50 px-3 py-3"><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-violet-500">Bagian</p><p className="truncate text-sm font-semibold text-slate-800">{department.name}</p></div><Button type="button" size="sm" variant="outline" onClick={() => { if (window.confirm(`Hapus Bagian ${department.name}?`)) deleteDepartmentMutation.mutate({ id: department.id }); }} disabled={deleteDepartmentMutation.isPending} className="shrink-0 border-rose-200 text-rose-700 hover:bg-rose-50">Hapus</Button></div>)}
                    </div>
                  </CardContent>
                </Card>
              </section>
            );
          })()}

          {activeNav === "Buat Tugas" && (() => {
            const categoriesList = taskCategoriesQuery.data ?? [];
            const uniqueCategories = Array.from(new Set(categoriesList.map((category: any) => category.categoryName)));
            const isRoutine = taskKind === "Rutin";
            const selectedCategory = categoriesList.find((category: any) => category.categoryName === selectedTaskAdminCategory && !category.subCategoryName)
              ?? categoriesList.find((category: any) => category.categoryName === selectedTaskAdminCategory);
            const selectedAssignee = visibleStaffProfiles.find((staff: any) => String(staff.userId ?? staff.id) === taskForm.staffId);
            const selectedAssigneeDepartment = getDepartmentName(selectedAssignee, departmentsQuery.data ?? []);
            const setTaskMode = (routine: boolean) => {
              setTaskKind(routine ? "Rutin" : "Sekali jalan");
              setTaskForm((current) => ({ ...current, isRoutine: routine, ...(routine ? { checklistItems: [], eventAt: "" } : {}) }));
            };
            const submitTask = (event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              try {
                const payload = buildAdminTaskPayload({ ...taskForm, subCategoryName: selectedTaskAdminSubCategory, isRoutine }, Number(selectedCategory?.id));
                adminAssignTaskMutation.mutate(payload);
              } catch (error) {
                setToastMsg(error instanceof Error ? error.message : "Lengkapi data tugas terlebih dahulu.");
                window.setTimeout(() => setToastMsg(""), 4000);
              }
            };
            return (
              <section className="space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="mb-1 text-sm font-medium text-amber-700">Pusat Tugas</p>
                    <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Buat Tugas</h2>
                    <p className="mt-2 text-sm text-slate-500">Satu alur untuk tugas sekali jalan maupun tugas rutin. Pilih jenis tugas, lalu isi bagian yang muncul.</p>
                  </div>
                  <Badge className={isRoutine ? "w-fit border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-50" : "w-fit border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50"}>
                    {isRoutine ? "Mode tugas rutin" : "Mode sekali jalan"}
                  </Badge>
                </div>
                <Card className="border-amber-100/95 bg-white/95 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                  <CardHeader className="border-b border-slate-100 pb-4">
                    <CardTitle className="text-lg">Informasi penugasan</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Field bertanda * wajib diisi. Tugas akan masuk ke daftar staff yang dipilih setelah disimpan.</p>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <form onSubmit={submitTask} className="max-w-3xl space-y-5">
                      <div className="rounded-2xl border border-amber-200 bg-[#fff8e8] p-4">
                        <Label className="text-xs uppercase tracking-[0.12em] text-amber-800">Jenis tugas</Label>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <button type="button" onClick={() => setTaskMode(false)} className={`rounded-xl border p-4 text-left transition ${!isRoutine ? "border-amber-400 bg-white shadow-sm" : "border-white bg-white/60 hover:border-amber-200"}`}>
                            <span className="flex items-center gap-2 text-sm font-semibold text-slate-900"><span className={`h-3 w-3 rounded-full border-2 ${!isRoutine ? "border-amber-600 bg-amber-500" : "border-slate-300"}`} />Sekali jalan</span>
                            <span className="mt-1 block pl-5 text-xs leading-5 text-slate-500">Satu deadline untuk satu penugasan.</span>
                          </button>
                          <button type="button" onClick={() => setTaskMode(true)} className={`rounded-xl border p-4 text-left transition ${isRoutine ? "border-violet-400 bg-white shadow-sm" : "border-white bg-white/60 hover:border-violet-200"}`}>
                            <span className="flex items-center gap-2 text-sm font-semibold text-slate-900"><span className={`h-3 w-3 rounded-full border-2 ${isRoutine ? "border-violet-600 bg-violet-500" : "border-slate-300"}`} />Rutin</span>
                            <span className="mt-1 block pl-5 text-xs leading-5 text-slate-500">Penugasan berulang dengan pola harian, mingguan, atau bulanan.</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Penugasan biasa <span className="font-normal text-slate-400">(opsional bila memakai checklist acara)</span></Label>
                          <select value={taskForm.staffId} onChange={(event) => {
                            const staff = visibleStaffProfiles.find((item: any) => String(item.userId ?? item.id) === event.target.value);
                            setTaskForm((current) => ({ ...current, staffId: event.target.value, staffName: staff?.personName ?? "" }));
                          }} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400">
                            <option value="">Pilih karyawan untuk tugas biasa</option>
                            {visibleStaffProfiles.map((staff: any) => <option key={staff.userId ?? staff.id} value={String(staff.userId ?? staff.id)}>{formatDepartmentOption(staff, staff.personName, departmentsQuery.data ?? [], staff.divisi)}</option>)}
                          </select>
                          {selectedAssignee && <div className="rounded-xl border border-violet-100 bg-violet-50/60 px-3 py-2 text-xs text-violet-900"><span className="font-semibold">Bagian:</span> {selectedAssigneeDepartment}</div>}
                        </div>
                        <div className="space-y-2">
                          <Label>Tingkat prioritas</Label>
                          <select value={taskForm.priority} onChange={(event) => setTaskForm((current) => ({ ...current, priority: event.target.value as AdminTaskFormState["priority"] }))} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400">
                            <option value="Darurat">Darurat</option><option value="Tinggi">Tinggi</option><option value="Sedang">Sedang</option><option value="Rendah">Rendah</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-2"><Label>Nama tugas *</Label><Input value={taskForm.title} onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))} placeholder="Contoh: Persiapan Ruang Ibadah & Multimedia" required /></div>
                      <div className="space-y-2"><Label>Deskripsi pekerjaan *</Label><Textarea value={taskForm.description} onChange={(event) => setTaskForm((current) => ({ ...current, description: event.target.value }))} placeholder="Rincian tugas yang harus dikerjakan..." rows={3} required /></div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Kategori tugas *</Label>
                          <select value={selectedTaskAdminCategory} onChange={(event) => { setSelectedTaskAdminCategory(event.target.value); setSelectedTaskAdminSubCategory(""); }} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400" required>
                            <option value="">Pilih kategori</option>{uniqueCategories.map((category: any) => <option key={String(category)} value={String(category)}>{String(category)}</option>)}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <Label>Subkategori <span className="font-normal text-slate-400">(opsional)</span></Label>
                          <select value={selectedTaskAdminSubCategory} onChange={(event) => setSelectedTaskAdminSubCategory(event.target.value)} disabled={!selectedTaskAdminCategory} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400 disabled:cursor-not-allowed disabled:bg-slate-50">
                            <option value="">{selectedTaskAdminCategory ? "Pilih subkategori" : "Pilih kategori terlebih dahulu"}</option>{categoriesList.filter((category: any) => category.categoryName === selectedTaskAdminCategory && Boolean(category.subCategoryName)).map((category: any) => <option key={category.id} value={String(category.subCategoryName)}>{String(category.subCategoryName)}</option>)}
                          </select>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div><Label className="text-sm font-semibold text-violet-950">Checklist kebutuhan acara per staff</Label><p className="mt-1 text-xs leading-5 text-violet-800">Setiap baris dikirim sebagai checklist tugas ke staff yang dipilih. Contoh: Soundsystem → Erwin, Multimedia → Reynhard, Support → Ida.</p></div>
                          <Button type="button" size="sm" variant="outline" disabled={isRoutine} className="border-violet-300 text-violet-900 hover:bg-white disabled:opacity-50" onClick={() => setTaskForm((current) => ({ ...current, eventAt: current.eventAt || getJakartaDateTimeLocalInput(), checklistItems: [...(current.checklistItems ?? []), { categoryName: selectedTaskAdminCategory || "Umum", subCategoryName: selectedTaskAdminSubCategory || "", itemName: "", staffId: "", staffName: "" }] }))}>+ Tambah Item</Button>
                        </div>
                        {(taskForm.checklistItems ?? []).length > 0 ? <div className="mt-4 space-y-2">{(taskForm.checklistItems ?? []).map((item, index) => <div key={index} className="grid gap-2 rounded-xl border border-violet-100 bg-white p-3 md:grid-cols-[0.9fr_0.9fr_1.2fr_1.2fr_auto]">
                          <Input value={item.categoryName} onChange={(event) => setTaskForm((current) => ({ ...current, checklistItems: (current.checklistItems ?? []).map((row, rowIndex) => rowIndex === index ? { ...row, categoryName: event.target.value } : row) }))} placeholder="Bagian: Media" className="h-9 text-xs" />
                          <Input value={item.subCategoryName} onChange={(event) => setTaskForm((current) => ({ ...current, checklistItems: (current.checklistItems ?? []).map((row, rowIndex) => rowIndex === index ? { ...row, subCategoryName: event.target.value } : row) }))} placeholder="Sub: Soundsystem" className="h-9 text-xs" />
                          <select value={item.staffId} onChange={(event) => { const staff = visibleStaffProfiles.find((profile: any) => String(profile.userId ?? profile.id) === event.target.value); setTaskForm((current) => ({ ...current, checklistItems: (current.checklistItems ?? []).map((row, rowIndex) => rowIndex === index ? { ...row, staffId: event.target.value, staffName: staff?.personName ?? "" } : row) })); }} className="h-9 min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-violet-400"><option value="">Pilih staff penanggung jawab</option>{visibleStaffProfiles.map((staff: any) => <option key={staff.userId ?? staff.id} value={String(staff.userId ?? staff.id)}>{staff.personName}</option>)}</select>
                          <Input value={item.itemName} onChange={(event) => setTaskForm((current) => ({ ...current, checklistItems: (current.checklistItems ?? []).map((row, rowIndex) => rowIndex === index ? { ...row, itemName: event.target.value } : row) }))} placeholder="Item: Mic" className="h-9 text-xs" />
                          <Button type="button" size="sm" variant="outline" className="h-9 border-rose-200 text-rose-700" onClick={() => setTaskForm((current) => ({ ...current, checklistItems: (current.checklistItems ?? []).filter((_, rowIndex) => rowIndex !== index) }))}>Hapus</Button>
                        </div>)}</div> : <p className="mt-3 rounded-xl border border-dashed border-violet-200 bg-white/70 p-3 text-xs text-violet-700">Belum ada checklist acara. Klik “Tambah Item”, tentukan bagian, staff penanggung jawab, dan item yang harus diperiksa.</p>}
                      </div>

                      {(taskForm.checklistItems ?? []).length > 0 && <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-4">
                        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_1.2fr] sm:items-end">
                          <div><Label className="text-sm font-semibold text-violet-950">Waktu mulai acara (WIB) *</Label><p className="mt-1 text-xs leading-5 text-violet-800">Staff hanya dapat mengubah checklist, unggah foto, dan mengirim bukti sampai 30 menit sebelum jam acara.</p></div>
                          <div className="space-y-2"><Input type="datetime-local" min={getJakartaDateTimeLocalInput(new Date(Date.now() + 30 * 60 * 1000))} value={taskForm.eventAt} onChange={(event) => setTaskForm((current) => ({ ...current, eventAt: event.target.value, dueDate: event.target.value ? event.target.value.slice(0, 10) : current.dueDate }))} required /><p className="text-[11px] text-violet-700">Batas pengumpulan otomatis: 30 menit sebelum waktu di atas.</p></div>
                        </div>
                      </div>}

                      {!isRoutine ? (
                        <div className="space-y-2"><Label>Estimasi waktu selesai *</Label><Input type="date" value={taskForm.dueDate} onChange={(event) => setTaskForm((current) => ({ ...current, dueDate: event.target.value }))} required /></div>
                      ) : (
                        <div className="space-y-4 rounded-2xl border border-violet-100 bg-violet-50/50 p-4">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2"><Label>Frekuensi pengulangan *</Label><select value={taskForm.routineFrequency} onChange={(event) => setTaskForm((current) => ({ ...current, routineFrequency: event.target.value as AdminTaskFormState["routineFrequency"], routineDetail: event.target.value === "Harian" ? "Setiap hari" : event.target.value === "Bulanan" ? "Tanggal 1 setiap bulan" : "Setiap Senin" }))} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-400"><option value="Harian">Harian</option><option value="Mingguan">Mingguan</option><option value="Bulanan">Bulanan</option></select></div>
                            <div className="space-y-2"><Label>Detail pengulangan *</Label>{taskForm.routineFrequency === "Harian" && <Input value={taskForm.routineDetail} onChange={(event) => setTaskForm((current) => ({ ...current, routineDetail: event.target.value }))} placeholder="Setiap hari" required />}{taskForm.routineFrequency === "Mingguan" && <select value={taskForm.routineDetail} onChange={(event) => setTaskForm((current) => ({ ...current, routineDetail: event.target.value }))} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-400" required>{["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"].map((day) => <option key={day} value={`Setiap ${day}`}>Setiap {day}</option>)}</select>}{taskForm.routineFrequency === "Bulanan" && <select value={taskForm.routineDetail} onChange={(event) => setTaskForm((current) => ({ ...current, routineDetail: event.target.value }))} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-400" required>{Array.from({ length: 31 }, (_, index) => <option key={index + 1} value={`Tanggal ${index + 1} setiap bulan`}>Tanggal {index + 1} setiap bulan</option>)}</select>}</div>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label>Tanggal mulai *</Label><Input type="date" value={taskForm.routineStartDate} onChange={(event) => setTaskForm((current) => ({ ...current, routineStartDate: event.target.value }))} required /></div><div className="space-y-2"><Label>Tanggal berakhir <span className="font-normal text-slate-400">(opsional)</span></Label><Input type="date" value={taskForm.routineEndDate} onChange={(event) => setTaskForm((current) => ({ ...current, routineEndDate: event.target.value }))} min={taskForm.routineStartDate || undefined} /></div></div>
                          <p className="text-xs leading-5 text-violet-800">Sistem menyimpan tugas sebagai tugas rutin dengan tanggal mulai dan pola pengulangan pada deskripsinya.</p>
                        </div>
                      )}

                      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="outline" onClick={() => setActiveNav("Semua Tugas")} className="border-slate-200">Batal</Button><Button type="submit" disabled={adminAssignTaskMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{adminAssignTaskMutation.isPending ? "Menyimpan..." : isRoutine ? "Simpan Tugas Rutin" : "Kirim Tugas ke Staff"}</Button></div>
                    </form>
                  </CardContent>
                </Card>
              </section>
            );
          })()}

          {activeNav === "Tugas Tertunda" && (
            <section className="space-y-5">
              <Card className="border-amber-100/95 bg-white/95 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="border-b border-slate-100 pb-4">
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                    <div>
                      <CardTitle className="text-lg">Tugas Tertunda (Terkait Pihak Lain)</CardTitle>
                      <p className="mt-1 text-xs text-slate-500">Daftar tugas yang statusnya tertunda karena menunggu koordinasi dengan pihak luar atau instansi terkait. Tugas pada halaman ini secara otomatis dikecualikan dari perhitungan KPI.</p>
                    </div>
                    <Badge className="border-amber-200 bg-amber-50 text-amber-800">
                      {isLiveAdmin ? `${(tasksQuery.data ?? []).filter((t: any) => t.status === "Tertunda" || t.isDelayedForOther).length} Tugas Tertunda` : "0 Tugas"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-5">
                  <div className="space-y-4">
                    {(isLiveAdmin ? (tasksQuery.data ?? []).filter((t: any) => t.status === "Tertunda" || t.isDelayedForOther) : []).map((task: any) => (
                      <article key={task.id} className="rounded-2xl border-2 border-slate-500/75 bg-[#fffdf8] p-5 shadow-[0_8px_18px_rgba(15,23,42,0.09)] ring-1 ring-slate-300/60">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge className="border-amber-200 bg-amber-100 text-amber-900">{task.staffName}</Badge>
                              <Badge className="border-amber-200 bg-amber-50 text-amber-700">Tertunda (Pihak Lain)</Badge>
                              <Badge className="border-slate-200 bg-white text-slate-600">Prioritas {task.priority ?? "Sedang"}</Badge>
                            </div>
                            <h3 className="mt-3 text-base font-semibold text-slate-950">{task.title}</h3>
                            <p className="mt-1 text-xs text-slate-500">Deadline: {task.dueDate ? new Date(`${task.dueDate}T00:00:00`).toLocaleDateString("id-ID") : "Belum diatur"}</p>
                            <p className="mt-2 text-sm leading-6 text-slate-600">{task.description || "Tidak ada deskripsi."}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                delayTaskMutation.mutate({ id: task.id, delayed: false, notes: "Dipulihkan kembali ke status aktif" });
                              }}
                              className="bg-amber-700 text-white hover:bg-amber-800"
                            >
                              Kembalikan ke Aktif
                            </Button>
                          </div>
                        </div>
                      </article>
                    ))}
                    {(isLiveAdmin ? (tasksQuery.data ?? []).filter((t: any) => t.status === "Tertunda" || t.isDelayedForOther) : []).length === 0 && (
                      <div className="py-12 text-center text-sm text-slate-500">
                        Tidak ada tugas yang berstatus tertunda saat ini. Seluruh tugas aktif berjalan normal.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

          {activeNav === "Semua Tugas" && (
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
                      <Button type="button" size="sm" variant="outline" onClick={() => { void tasksQuery.refetch(); }} disabled={tasksQuery.isFetching} className="h-10 border-amber-200 text-slate-700 hover:bg-amber-50" title="Muat ulang tugas terbaru"><RefreshCw className={`mr-1.5 h-4 w-4 ${tasksQuery.isFetching ? "animate-spin" : ""}`} />{tasksQuery.isFetching ? "Memuat..." : "Refresh"}</Button>
                      <div className="flex rounded-xl border border-slate-200 bg-white p-1"><button type="button" onClick={() => setTaskViewMode("list")} className={`rounded-lg p-2 ${taskViewMode === "list" ? "bg-[#17233d] text-white" : "text-slate-500 hover:bg-slate-50"}`} aria-label="Tampilan daftar"><List className="h-4 w-4" /></button><button type="button" onClick={() => setTaskViewMode("grid")} className={`rounded-lg p-2 ${taskViewMode === "grid" ? "bg-[#17233d] text-white" : "text-slate-500 hover:bg-slate-50"}`} aria-label="Tampilan grid"><LayoutGrid className="h-4 w-4" /></button></div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs"><div className="flex flex-wrap items-center gap-2"><Badge className="border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50">{isLiveAdmin ? `${filteredTasks.length} tugas ditemukan` : "Belum ada data"}</Badge><Badge className="border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-50">Rata-rata KPI: {isLiveAdmin ? `${averageKpi}/5` : "—"}</Badge><Badge className="border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50">Review pending: {pendingReviewCount}</Badge></div><Button type="button" size="sm" variant="outline" onClick={() => { if (window.confirm("Reset seluruh tugas menjadi 'Belum Mulai' dan kembalikan nilai KPI staff ke 0%?")) { resetAllTasksMutation.mutate(); } }} className="border-amber-300 bg-amber-50/50 text-amber-900 hover:bg-amber-100">Reset Semua Tugas ke 0%</Button></div>
                </CardHeader>
                <CardContent className="p-5">
                  <div className={taskViewMode === "grid" ? "grid gap-4 xl:grid-cols-2" : "space-y-4"}>
                    {(isLiveAdmin ? filteredTasks : []).map((task: any) => {
                      const isFinalized = isTaskKpiFinalized(task);
                      const storedCommunication = Number(task.kpiCommunicationScore ?? 0);
                      const storedCreativity = Number(task.kpiCreativityScore ?? 0);
                      const draft = taskReviewState[task.id] ?? { accuracy: Number(task.kpiTimelinessScore ?? task.kpiAccuracyScore ?? 5), communication: storedCommunication > 0 ? storedCommunication : DEFAULT_MANUAL_KPI_SCORE, creativity: storedCreativity > 0 ? storedCreativity : DEFAULT_MANUAL_KPI_SCORE, notes: task.adminReviewNotes ?? "" };
                      const automaticAccuracy = Number(task.kpiTimelinessScore ?? task.kpiAccuracyScore ?? 5);
                      const automaticQuality = Number(task.kpiQualityScore ?? 0);
                      const automaticResponsiveness = Number(task.kpiResponsivenessScore ?? 0);
                      const automaticDocumentation = Number(task.kpiDocumentationScore ?? 0);
                      const hasAdminReviewed = task.status === "Selesai" && Boolean(task.kpiScore);
                      const finalQuality = hasAdminReviewed ? automaticQuality : 0;
                      const finalResponsiveness = hasAdminReviewed ? automaticResponsiveness : 0;
                      const finalDocumentation = hasAdminReviewed ? automaticDocumentation : 0;
                      const isReviewedByAdmin = task.status === "Selesai" && Boolean(task.kpiScore);
                      const score = isReviewedByAdmin ? Number(String(task.kpiScore).split("/")[0]) : null;
                      const activityCount = Array.isArray(task.activities) ? task.activities.length : 0;
                      const isSubmitted = task.status === "Submit Done" || task.status === "Terlambat";
                      const isLate = task.status === "Terlambat" || (task.dueDate && new Date(`${task.dueDate}T23:59:59`) < new Date() && task.status !== "Selesai");
                      const canReturnForRevision = canReturnTaskForRevision(task);
                      const updateDraft = (patch: Partial<typeof draft>) => setTaskReviewState((current) => ({ ...current, [task.id]: { ...draft, ...patch } }));
                      return (
                        <article key={task.id} className="rounded-2xl border-2 border-slate-500/75 bg-[#fffdf8] p-5 shadow-[0_8px_18px_rgba(15,23,42,0.09)] ring-1 ring-slate-300/60">
                          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge className="border-amber-200 bg-amber-100 text-amber-900 hover:bg-amber-100">{task.staffName}</Badge><Badge className={task.status === "Selesai" ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50" : task.status === "Submit Done" ? "border-amber-200 bg-amber-500 text-white hover:bg-amber-500" : isLate ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50" : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-50"}>{isLate && task.status !== "Selesai" ? "Terlambat" : task.status}</Badge><Badge className="border-slate-200 bg-white text-slate-600 hover:bg-white">Prioritas {task.priority ?? "Sedang"}</Badge></div><h3 className="mt-3 text-base font-semibold text-slate-950">{task.title}</h3><div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-550"><span>Deadline: {task.dueDate ? new Date(`${task.dueDate}T00:00:00`).toLocaleDateString("id-ID") : "Belum diatur"}</span><input type="date" defaultValue={task.dueDate} onChange={(event) => { const newDate = event.target.value; if (newDate) { updateTaskDeadlineMutation.mutate({ id: task.id, dueDate: newDate }); } }} title="Ubah deadline tugas" className="h-7 rounded border border-amber-200 bg-white px-2 text-[11px] outline-none focus:border-amber-400" />{task.adminEstimatedDueDate ? ` · Estimasi Admin: ${new Date(`${task.adminEstimatedDueDate}T00:00:00`).toLocaleDateString("id-ID")}` : ""}</div><p className="mt-2 text-sm leading-6 text-slate-600">{task.description || "Tidak ada deskripsi pekerjaan."}</p></div>
                            <div className="flex items-center gap-3 lg:shrink-0"><div className="text-right"><p className="text-[10px] uppercase tracking-wider text-slate-400">Nilai KPI</p><p className="text-2xl font-bold text-amber-700">{isReviewedByAdmin ? task.kpiScore : "Belum Dinilai"}</p></div>{taskPhotoPreviewUrl(task.proofPhotoUrl) ? <a href={taskPhotoPreviewUrl(task.proofPhotoUrl) ?? undefined} target="_blank" rel="noopener noreferrer" className="block group relative" title="Klik untuk lihat ukuran penuh"><img src={taskPhotoPreviewUrl(task.proofPhotoUrl) ?? undefined} alt={`Bukti ${task.title}`} className="h-16 w-16 rounded-xl border border-amber-200 object-cover shadow-sm group-hover:opacity-90 transition-opacity" onError={(e) => { const target = e.target as HTMLImageElement; target.onerror = null; target.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' fill='%23e2e8f0'><rect width='64' height='64' rx='12'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%2364748b' font-size='10' font-family='sans-serif'>Foto</text></svg>"; }} /></a> : <div className="flex h-16 w-16 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 text-slate-400"><ImageIcon className="h-5 w-5" /><span className="mt-1 text-[9px]">Tanpa foto</span></div>}</div>
                          </div>
                          <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/35 p-3">
                            <div>
                              <p className="text-xs font-semibold text-slate-800">Aktivitas dalam tugas ({activityCount})</p>
                              <p className="text-[11px] text-slate-500">Riwayat progres yang ditambahkan staff.</p>
                            </div>
                            {activityCount > 0 ? (
                              <div className="mt-3 space-y-1.5">
                                {task.activities.map((activity: any) => <div key={activity.id} className="rounded-lg border border-slate-200 bg-white p-2 text-xs"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold text-slate-800">{activity.activityTitle}</span><span className="text-[10px] text-slate-400">{activity.activityDate}</span></div>{activity.notes && <p className="mt-1 whitespace-pre-wrap text-slate-600">{activity.notes}</p>}</div>)}
                              </div>
                            ) : <p className="mt-3 text-[11px] italic text-slate-500">Belum ada aktivitas tambahan.</p>}
                          </div>
                          <div className="mt-5 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                            <div className="min-w-0 space-y-4">
                              <div className="rounded-xl border border-amber-100 bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wider text-slate-700">Bukti pekerjaan & Dokumentasi otomatis</p>{taskPhotoPreviewUrl(task.proofPhotoUrl) ? <div className="mt-3 space-y-2"><CopyableEvidenceLink value={task.proofPhotoUrl ?? ""} /><a href={taskPhotoPreviewUrl(task.proofPhotoUrl) ?? undefined} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 transition-colors"><span>Buka Link Bukti ↗</span></a><span className="text-[11px] text-emerald-700 font-medium">Terlampir</span></div> : null}<p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-900">Dokumentasi terdeteksi: {task.proofPhotoUrl ? "bukti tersedia" : "belum ada bukti"} · {activityCount} aktivitas tercatat · skor otomatis {finalDocumentation > 0 ? `${finalDocumentation}/5` : "belum dihitung"}</p>{task.adminReviewNotes && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-emerald-900">Catatan terakhir: {task.adminReviewNotes}</p>}</div>
                              <TaskConversationPanel taskId={task.id} />
                            </div>
                            <div className="rounded-xl border border-amber-100 bg-white p-4">
                              <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">Penilaian KPI Tugas (Skala 1 - 5)</p><p className="mt-1 text-[10px] text-slate-500">Otomatis: Ketepatan, Kualitas, Responsivitas, Dokumentasi · Atasan: Komunikasi dan Kreativitas</p>
                              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-3">
                                  <label className="text-[11px] font-medium text-blue-900">1. Ketepatan (Otomatis)</label>
                                  <p className="mt-2 text-sm font-bold text-blue-800">{hasAdminReviewed && (task.kpiTimelinessScore ?? task.kpiAccuracyScore) ? `${task.kpiTimelinessScore ?? task.kpiAccuracyScore}/5` : "Belum dihitung"}</p>
                                  <p className="mt-1 text-[10px] leading-4 text-blue-700">Dihitung dari waktu submit dibandingkan deadline setelah review atasan.</p>
                                </div>
                                <div className="rounded-lg border border-amber-100 bg-amber-50/50 p-3">
                                  <label className="text-[11px] font-medium text-amber-900">2. Kualitas Hasil Kerja (Otomatis)</label>
                                  <p className="mt-2 text-sm font-bold text-amber-800">{finalQuality > 0 ? `${finalQuality}/5` : "Belum dihitung"}</p>
                                  <p className="mt-1 text-[10px] leading-4 text-amber-700">Berdasarkan {task.revisionCount ?? 0} kali pekerjaan dikembalikan untuk revisi.</p>
                                </div>
                                <div className="rounded-lg border border-violet-100 bg-violet-50/60 p-3">
                                  <label className="text-[11px] font-medium text-violet-900">3. Responsivitas (Otomatis)</label>
                                  <p className="mt-2 text-sm font-bold text-violet-800">{finalResponsiveness > 0 ? `${finalResponsiveness}/5` : "Belum dihitung"}</p>
                                  <p className="mt-1 text-[10px] leading-4 text-violet-700">Kecepatan dari tugas diberikan sampai staff mulai mengerjakan.</p>
                                </div>
                                <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-3">
                                  <label className="text-[11px] font-medium text-emerald-900">4. Dokumentasi (Otomatis)</label>
                                  <p className="mt-2 text-sm font-bold text-emerald-800">{finalDocumentation > 0 ? `${finalDocumentation}/5` : "Belum dihitung"}</p>
                                  <p className="mt-1 text-[10px] leading-4 text-emerald-700">Catatan aktivitas dan foto bukti pekerjaan.</p>
                                </div>
                                <div>
                                  <label className="text-[11px] font-medium text-slate-600">5. Komunikasi (Atasan)</label>
                                  <select value={draft.communication} onChange={(event) => updateDraft({ communication: Number(event.target.value) })} disabled={isFinalized} className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none focus:border-amber-400 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500">
                                    <option value={5}>5 - Sangat Komunikatif</option>
                                    <option value={4}>4 - Baik & Responsif</option>
                                    <option value={3}>3 - Cukup</option>
                                    <option value={2}>2 - Kurang Koordinasi</option>
                                    <option value={1}>1 - Sulit Dihubungi</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="text-[11px] font-medium text-slate-600">6. Kreativitas (Atasan)</label>
                                  <select value={draft.creativity} onChange={(event) => updateDraft({ creativity: Number(event.target.value) })} disabled={isFinalized} className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none focus:border-amber-400 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500">
                                    <option value={5}>5 - Sangat Inovatif</option>
                                    <option value={4}>4 - Baik & Inisiatif</option>
                                    <option value={3}>3 - Standar / Sesuai Arahan</option>
                                    <option value={2}>2 - Kurang Inisiatif</option>
                                    <option value={1}>1 - Pasif</option>
                                  </select>
                                </div>
                              </div>
                              <div className="mt-3">
                                <textarea value={draft.notes} onChange={(event) => updateDraft({ notes: event.target.value })} disabled={isFinalized} placeholder={isFinalized ? "Penilaian sudah dikunci setelah tugas selesai." : "Catatan review atau arahan atasan..."} className="h-16 w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-amber-400 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500" />
                              </div>
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs text-slate-500">Rata-rata KPI: <strong className="text-amber-700">{isReviewedByAdmin ? `${score}/5` : "Belum Dinilai"}</strong> · Otomatis: Ketepatan {hasAdminReviewed ? `${task.kpiTimelinessScore ?? task.kpiAccuracyScore}/5` : "—"}, Kualitas {automaticQuality > 0 ? `${automaticQuality}/5` : "—"}, Responsivitas {automaticResponsiveness > 0 ? `${automaticResponsiveness}/5` : "—"}, Dokumentasi {automaticDocumentation > 0 ? `${automaticDocumentation}/5` : "—"}</span>
                                <div className="mt-2 text-xs text-slate-500">
                                  Jumlah Revisi: <strong className="text-amber-700">{task.revisionCount ?? 0}x</strong> (Kualitas Hasil Kerja Otomatis: <strong className="text-amber-700">{automaticQuality > 0 ? `${automaticQuality}/5` : "Belum dihitung"}</strong>)
                                </div>
                                <div className="mt-3 flex flex-wrap gap-2 items-center justify-between">
                                  <div className="flex flex-wrap gap-2">
                                    {task.status === "Selesai" ? (
                                      <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">Tugas sudah selesai dan dinilai</span>
                                    ) : (
                                      <>
                                        <Button type="button" size="sm" variant="outline" disabled={!canReturnForRevision || returnForRevisionMutation.isPending} title={!canReturnForRevision ? "Tugas sudah dikembalikan dan masih menunggu pengerjaan ulang staff" : "Kembalikan tugas untuk revisi"} onClick={() => returnForRevisionMutation.mutate({ id: task.id, adminReviewNotes: draft.notes || "Mohon lakukan revisi dan perbaikan sesuai catatan atasan." })} className="border-amber-300 text-xs text-amber-800 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50">{canReturnForRevision ? "Kembalikan untuk Revisi" : "Sudah Dikembalikan"}</Button>
                                        <Button type="button" size="sm" onClick={() => reviewTaskMutation.mutate({ id: task.id, kpiAccuracyScore: Number(task.kpiTimelinessScore ?? task.kpiAccuracyScore ?? 5), kpiCommunicationScore: draft.communication, kpiCreativityScore: draft.creativity, adminReviewNotes: draft.notes || undefined })} className="bg-[#17233d] text-xs text-white hover:bg-[#223252]">Setujui & Selesaikan</Button>
                                      </>
                                    )}
                                    {task.status !== "Selesai" && (task.status === "Tertunda" || task.isDelayedForOther ? (
                                      <Button type="button" size="sm" variant="outline" onClick={() => delayTaskMutation.mutate({ id: task.id, delayed: false, notes: draft.notes || "Dipulihkan ke status aktif" })} className="border-emerald-300 text-xs text-emerald-800 hover:bg-emerald-50">Pulihkan ke Aktif</Button>
                                    ) : (
                                      <Button type="button" size="sm" variant="outline" onClick={() => delayTaskMutation.mutate({ id: task.id, delayed: true, notes: draft.notes || "Ditunda karena pihak/orang lain" })} className="border-amber-300 text-xs text-amber-800 hover:bg-amber-50">⏰ Tandai Tertunda</Button>
                                    ))}
                                  </div>
                                  <Button type="button" size="sm" variant="destructive" onClick={() => {
                                    if (window.confirm("Apakah Anda yakin ingin menghapus tugas ini?")) {
                                      deleteTaskMutation.mutate({ id: task.id });
                                    }
                                  }} className="bg-rose-600 text-xs text-white hover:bg-rose-700">Hapus Tugas</Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </section>
          )}
          {activeNav === "Kelola Admin" && isOwner && (
            <section className="space-y-5">
              <Card className="border-amber-100/90 bg-white/90 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">Kelola Admin / HR & Izin Akses</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Hanya email terdaftar di bawah yang diizinkan masuk sebagai Admin. Login Gmail biasa akan ditolak.</p>
                    <p className="mt-1 text-xs font-medium text-amber-700">Centang <span className="font-semibold">Super Admin</span> agar admin dapat melihat dan mereview seluruh halaman/tugas seperti Owner. Pengaturan ini hanya dapat diubah Owner.</p>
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
                      setToastMsg(`Email ${email} ditambahkan sebagai Admin.`);
                      window.setTimeout(() => setToastMsg(""), 3000);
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
                        <th className="px-5 py-4 font-medium">Super Admin</th>
                        <th className="px-5 py-4 font-medium">Hak Akses Menu yang Diizinkan</th>
                        <th className="px-5 py-4 font-medium">Ditambahkan Oleh</th>
                        <th className="px-5 py-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(isLiveAdmin ? (adminsQuery.data ?? []) : []).map((admin) => {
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
                              <div className="mt-2 text-xs text-slate-500">
                                <p className="font-semibold text-slate-700">Lingkup Bagian / Bidang Review:</p>
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {departmentsQuery.data && Array.isArray(departmentsQuery.data)
                                    ? departmentsQuery.data.map((dept: any) => {
                                        const parsedDeptIds = (() => {
                                          try {
                                            const arr = JSON.parse(admin.departmentIds || "[]");
                                            if (Array.isArray(arr)) return arr.map(Number);
                                          } catch {}
                                          return admin.departmentId ? [Number(admin.departmentId)] : [];
                                        })();
                                        const isDeptChecked = parsedDeptIds.includes(Number(dept.id));
                                        return (
                                          <label key={dept.id} className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] cursor-pointer border ${isDeptChecked ? "border-amber-300 bg-amber-50 text-amber-900" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
                                            <input
                                              type="checkbox"
                                              checked={isDeptChecked}
                                              onChange={(e) => {
                                                const checked = e.target.checked;
                                                let nextIds = [...parsedDeptIds];
                                                if (checked) {
                                                  if (!nextIds.includes(Number(dept.id))) nextIds.push(Number(dept.id));
                                                } else {
                                                  nextIds = nextIds.filter((id) => id !== Number(dept.id));
                                                }
                                                updateAdminDepartmentsMutation.mutate({ id: admin.id, departmentIds: nextIds });
                                              }}
                                              className="rounded border-slate-300 text-amber-600"
                                            />
                                            <span>{dept.name}</span>
                                          </label>
                                        );
                                      })
                                    : null}
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <label className={`flex max-w-[170px] items-start gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer ${admin.isSuperAdmin ? "border-amber-300 bg-amber-50 text-amber-900" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
                                <input
                                  type="checkbox"
                                  checked={Boolean(admin.isSuperAdmin)}
                                  onChange={(e) => updateAdminSuperAdminMutation.mutate({ id: admin.id, isSuperAdmin: e.target.checked })}
                                  className="mt-0.5 rounded border-slate-300 text-amber-600"
                                />
                                <span>
                                  <span className="block font-semibold">{admin.isSuperAdmin ? "Aktif" : "Nonaktif"}</span>
                                  <span className="mt-0.5 block text-[10px] leading-4 text-slate-500">Akses penuh seperti Owner</span>
                                </span>
                              </label>
                            </td>
                            <td className="px-5 py-4">
                              <div className="space-y-2 max-w-sm">
                                {ADMIN_MENU_HIERARCHY.map(main => {
                                  const allSubIds = main.subMenus.map(s => s.id);
                                  const isMainFullyChecked = parsedPerms.includes("*") || allSubIds.every(id => parsedPerms.includes(id));
                                  const isMainPartiallyChecked = !isMainFullyChecked && allSubIds.some(id => parsedPerms.includes(id));
                                  return (
                                    <div key={main.id} className="rounded-lg border border-slate-200 bg-slate-50/50 p-2">
                                      <label className="flex items-center gap-2 font-semibold text-xs text-slate-900 cursor-pointer select-none">
                                        <input
                                          type="checkbox"
                                          checked={isMainFullyChecked}
                                          ref={el => { if (el) el.indeterminate = isMainPartiallyChecked; }}
                                          onChange={(e) => {
                                            const checked = e.target.checked;
                                            let updated = [...parsedPerms];
                                            if (updated.includes("*")) {
                                              // expand * into all default subs first
                                              updated = [];
                                              ADMIN_MENU_HIERARCHY.forEach(m => m.subMenus.forEach(s => updated.push(s.id)));
                                            }
                                            if (checked) {
                                              allSubIds.forEach(id => { if (!updated.includes(id)) updated.push(id); });
                                            } else {
                                              updated = updated.filter(id => !allSubIds.includes(id));
                                            }
                                            updateAdminPermissionsMutation.mutate({ id: admin.id, permissions: updated });
                                          }}
                                          className="rounded border-slate-300 text-amber-600"
                                        />
                                        <span>📁 {main.label}</span>
                                      </label>
                                      <div className="mt-1.5 ml-5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                                        {main.subMenus.map(sub => {
                                          const isSubChecked = parsedPerms.includes("*") || parsedPerms.includes(sub.id);
                                          return (
                                            <label key={sub.id} className={`flex items-center gap-1.5 rounded px-2 py-1 text-[11px] cursor-pointer border ${isSubChecked ? "border-amber-300 bg-amber-50 text-amber-900" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
                                              <input
                                                type="checkbox"
                                                checked={isSubChecked}
                                                onChange={(e) => {
                                                  const checked = e.target.checked;
                                                  let updated = [...parsedPerms];
                                                  if (updated.includes("*")) {
                                                    updated = [];
                                                    ADMIN_MENU_HIERARCHY.forEach(m => m.subMenus.forEach(s => updated.push(s.id)));
                                                  }
                                                  if (checked) {
                                                    if (!updated.includes(sub.id)) updated.push(sub.id);
                                                  } else {
                                                    updated = updated.filter(id => id !== sub.id);
                                                  }
                                                  updateAdminPermissionsMutation.mutate({ id: admin.id, permissions: updated });
                                                }}
                                                className="rounded border-slate-300 text-amber-600"
                                              />
                                              <span>{sub.label}</span>
                                            </label>
                                          );
                                        })}
                                      </div>
                                    </div>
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
                                  setToastMsg(`Admin ${admin.email} dihapus.`);
                                  window.setTimeout(() => setToastMsg(""), 3000);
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

          <footer className="mt-8 flex flex-col gap-2 border-t border-amber-100/80 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between"><span>Portal Admin / HR · {isLiveAdmin ? "Data produksi" : "Menunggu sesi"}</span><span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-amber-600" />Aksi persetujuan tercatat untuk audit</span></footer>
        </main>
      </div>
      {toastNotificationMsg && <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#17233d] px-4 py-3 text-sm text-white shadow-xl"><CheckCircle2 className="h-4 w-4 text-emerald-300" />{toastNotificationMsg}</div>}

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
              const personName = String(fd.get("personName") || "Staff Baru");
              const divisi = String(fd.get("divisi") || "General");
              const selectedDeptIds = fd.getAll("departmentIds").map(v => Number(v)).filter(n => !isNaN(n) && n > 0);
              const departmentId = selectedDeptIds[0] ?? null;
              const departmentIds = selectedDeptIds;
              const jabatan = String(fd.get("jabatan") || "Staff");
              const accessCode = String(fd.get("accessCode") || `EMP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`);
              const telegramChatId = String(fd.get("telegramChatId") || "").trim();
              const canManageRoomBooking = fd.get("canManageRoomBooking") === "on";
              const canManageInventory = fd.get("canManageInventory") === "on";
              const annualLeaveBalance = Number(fd.get("annualLeaveBalance") || 12);
              if (isLiveAdmin) {
                addStaffMutation.mutate({ personName, divisi, departmentId, departmentIds, jabatan, accessCode, telegramChatId: telegramChatId || undefined, canManageRoomBooking, canManageInventory, annualLeaveBalance, status: "Aktif" });
              } else {
                setDemoStaffList([{ id: demoStaffList.length + 1, name: personName, divisi, departmentId, departmentIds: JSON.stringify(departmentIds), jabatan, accessCode, telegramChatId, canManageRoomBooking, canManageInventory, annualLeaveBalance, status: "Aktif" }, ...demoStaffList]);
                setShowAddStaffModal(false);
                setToastMsg(`Karyawan ${personName} berhasil ditambahkan.`);
                window.setTimeout(() => setToastMsg(""), 3000);
              }
            }} className="mt-5 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Nama Karyawan</label>
                <input required name="personName" placeholder="Nama lengkap" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Divisi</label>
                <input required name="divisi" placeholder="Contoh: Pastoral, Multimedia, Operation" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Bagian / Bidang (Pilih satu atau lebih)</label>
                <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                  {(departmentsQuery.data ?? []).length === 0 ? (
                    <p className="text-xs text-slate-400">Belum ada Bagian/Bidang yang dibuat.</p>
                  ) : (
                    (departmentsQuery.data ?? []).map((department: any) => (
                      <label key={department.id} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer hover:bg-amber-50 p-1 rounded">
                        <input type="checkbox" name="departmentIds" value={department.id} className="rounded border-slate-300 text-amber-600 focus:ring-amber-500" />
                        <span>{department.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Jabatan</label>
                <input required name="jabatan" defaultValue="Staff" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Kode Akses</label>
                <input required name="accessCode" placeholder="Contoh: EMP-0SZMI5" className="h-11 w-full rounded-xl border border-slate-200 px-3 font-mono text-sm uppercase outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Total Cuti Tahunan</label>
                <input required type="number" min="0" max="366" name="annualLeaveBalance" defaultValue="12" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Telegram Chat ID <span className="font-normal normal-case text-slate-400">(opsional)</span></label>
                <input name="telegramChatId" inputMode="numeric" placeholder="Contoh: 123456789" className="h-11 w-full rounded-xl border border-slate-200 px-3 font-mono text-sm outline-none focus:border-amber-400" />
                <p className="text-[11px] leading-4 text-slate-500">Diperlukan agar staff menerima reminder tugas melalui Telegram. Staff dapat memperoleh ID ini dari bot yang digunakan.</p>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <input type="checkbox" id="canManageRoomBooking" name="canManageRoomBooking" className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500" />
                <label htmlFor="canManageRoomBooking" className="text-sm font-medium text-slate-700">Boleh kelola Pemesanan Ruangan</label>
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="canManageInventory" name="canManageInventory" className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500" />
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
                setToastMsg("Barang inventaris ditambahkan.");
                window.setTimeout(() => setToastMsg(""), 3000);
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
                        setToastMsg("Foto berhasil diunggah.");
                        window.setTimeout(() => setToastMsg(""), 3000);
                      }
                    } catch (e) {
                      setToastMsg("Gagal mengunggah foto.");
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
              const selectedDeptIds = fd.getAll("departmentIds").map(v => Number(v)).filter(n => !isNaN(n) && n > 0);
              const departmentId = selectedDeptIds[0] ?? null;
              const departmentIds = selectedDeptIds;
              const jabatan = String(fd.get("jabatan") || "");
              const accessCode = String(fd.get("accessCode") || editingStaff.accessCode || "");
              const telegramChatId = String(fd.get("telegramChatId") || "").trim();
              const canManageRoomBooking = fd.get("canManageRoomBooking") === "on";
              const canManageInventory = fd.get("canManageInventory") === "on";
              const status = String(fd.get("status") || "Aktif") as "Aktif" | "Terminate";

              if (isLiveAdmin) {
                updateStaffMutation.mutate({ staffId: editingStaff.id, personName, divisi, departmentId, departmentIds, jabatan, accessCode, telegramChatId: telegramChatId || undefined, canManageRoomBooking, canManageInventory, status });
              } else {
                setDemoStaffList((current) => current.map((st) => st.id === editingStaff.id ? { ...st, name: personName, divisi, departmentId, departmentIds: JSON.stringify(departmentIds), jabatan, accessCode, telegramChatId, canManageRoomBooking, canManageInventory, status } : st));
                setShowEditModal(false);
                setEditingStaff(null);
                setToastMsg("Data karyawan berhasil diperbarui.");
                window.setTimeout(() => setToastMsg(""), 3000);
              }
            }} className="mt-5 space-y-4">
              {(() => {
                const existingDeptIdsParsed = (() => {
                  try {
                    const parsed = JSON.parse(editingStaff.departmentIds || "[]");
                    return Array.isArray(parsed) ? parsed : [];
                  } catch {
                    return editingStaff.departmentId ? [editingStaff.departmentId] : [];
                  }
                })();
                return (
                  <>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Nama</label>
                      <input required name="personName" defaultValue={editingStaff.personName ?? editingStaff.name} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Divisi</label>
                      <input required name="divisi" defaultValue={editingStaff.divisi} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Bagian / Bidang (Pilih satu atau lebih)</label>
                      <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                        {(departmentsQuery.data ?? []).length === 0 ? (
                          <p className="text-xs text-slate-400">Belum ada Bagian/Bidang yang dibuat.</p>
                        ) : (
                          (departmentsQuery.data ?? []).map((department: any) => {
                            const isChecked = existingDeptIdsParsed.includes(department.id);
                            return (
                              <label key={department.id} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer hover:bg-amber-50 p-1 rounded">
                                <input type="checkbox" name="departmentIds" value={department.id} defaultChecked={isChecked} className="rounded border-slate-300 text-amber-600 focus:ring-amber-500" />
                                <span>{department.name}</span>
                              </label>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </>
                );
              })()}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Kode Akses</label>
                <input required name="accessCode" defaultValue={editingStaff.accessCode} className="h-11 w-full rounded-xl border border-slate-200 px-3 font-mono text-sm uppercase outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Jabatan</label>
                <input required name="jabatan" defaultValue={editingStaff.jabatan} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-amber-400" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Telegram Chat ID <span className="font-normal normal-case text-slate-400">(opsional)</span></label>
                <input name="telegramChatId" inputMode="numeric" defaultValue={editingStaff.telegramChatId ?? ""} placeholder="Contoh: 123456789" className="h-11 w-full rounded-xl border border-slate-200 px-3 font-mono text-sm outline-none focus:border-amber-400" />
                <p className="text-[11px] leading-4 text-slate-500">Reminder tugas hanya dikirim bila ID Telegram staff sudah diisi.</p>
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

      {editingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-amber-200 bg-[#fffdf8] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-amber-100 pb-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Edit Booking Ruangan</h2>
                <p className="mt-1 text-xs text-slate-500">{editingBooking.bookingCode} · {editingBooking.applicantName}</p>
              </div>
              <button type="button" onClick={() => setEditingBooking(null)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100" aria-label="Tutup edit booking"><X className="h-5 w-5" /></button>
            </div>
            <form
              className="mt-5 space-y-5"
              onSubmit={(event) => {
                event.preventDefault();
                if (bookingEditForm.roomReplacements.length === 0) {
                  setToastMsg("Tidak ada ruangan pada booking ini.");
                  window.setTimeout(() => setToastMsg(""), 3500);
                  return;
                }
                if (!bookingEditForm.eventDate || !bookingEditForm.startTime || !bookingEditForm.endTime) {
                  setToastMsg("Tanggal, jam mulai, dan jam selesai wajib diisi.");
                  window.setTimeout(() => setToastMsg(""), 3500);
                  return;
                }
                const roomIds = bookingEditForm.roomReplacements.map((r) => r.newRoomId);
                if (isLiveAdmin) {
                  updateBookingScheduleMutation.mutate({
                    bookingId: editingBooking.id,
                    roomIds,
                    eventDate: bookingEditForm.eventDate,
                    startTime: bookingEditForm.startTime,
                    endTime: bookingEditForm.endTime,
                    adminNotes: bookingEditForm.adminNotes,
                  });
                } else {
                  setEditingBooking(null);
                  setToastMsg("Perubahan booking disimpan (demo).");
                  window.setTimeout(() => setToastMsg(""), 3000);
                }
              }}
            >
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-900">
                Status saat ini: <strong>{editingBooking.status}</strong>. Kolom kiri menampilkan ruangan yang dipesan pemohon, sedangkan kolom kanan memungkinkan Anda mengalihkan setiap ruangan ke ruangan alternatif secara independen.
              </div>
              <div className="space-y-3">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Pengaturan Per Ruangan (Alihkan jika tidak tersedia)</Label>
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {bookingEditForm.roomReplacements.map((item, index) => (
                    <div key={index} className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Ruangan Semula</span>
                        <div className="mt-1 font-medium text-slate-800 text-sm">{item.originalRoomName} ({item.branch})</div>
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider block mb-1">Ruangan Pengganti</label>
                        <select
                          value={item.newRoomId}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setBookingEditForm((current) => {
                              const updated = [...current.roomReplacements];
                              updated[index] = { ...updated[index], newRoomId: val };
                              return { ...current, roomReplacements: updated };
                            });
                          }}
                          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400 font-medium text-slate-800"
                        >
                          {(isLiveAdmin ? (roomCatalogsQuery.data ?? []) : demoRoomCatalog).map((room: any) => (
                            <option key={room.id} value={room.id}>{room.roomName} ({room.branch} - kap. {room.capacity})</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2"><Label htmlFor="booking-edit-date">Tanggal kegiatan</Label><Input id="booking-edit-date" type="date" value={bookingEditForm.eventDate} onChange={(event) => setBookingEditForm((current) => ({ ...current, eventDate: event.target.value }))} required /></div>
                <div className="space-y-2"><Label htmlFor="booking-edit-start">Jam mulai</Label><Input id="booking-edit-start" type="time" value={bookingEditForm.startTime} onChange={(event) => setBookingEditForm((current) => ({ ...current, startTime: event.target.value }))} required /></div>
                <div className="space-y-2"><Label htmlFor="booking-edit-end">Jam selesai</Label><Input id="booking-edit-end" type="time" value={bookingEditForm.endTime} onChange={(event) => setBookingEditForm((current) => ({ ...current, endTime: event.target.value }))} required /></div>
              </div>
              <div className="space-y-2"><Label htmlFor="booking-edit-notes">Catatan perubahan untuk pemesan</Label><Textarea id="booking-edit-notes" value={bookingEditForm.adminNotes} onChange={(event) => setBookingEditForm((current) => ({ ...current, adminNotes: event.target.value }))} placeholder="Contoh: Ruangan dialihkan karena ruang sebelumnya digunakan untuk kegiatan gereja." rows={4} /></div>
              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
                <Button type="button" variant="outline" onClick={() => setEditingBooking(null)}>Tutup</Button>
                <Button type="submit" disabled={updateBookingScheduleMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{updateBookingScheduleMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedInvHistoryItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl border border-amber-200 bg-[#fffdf8] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-amber-100 pb-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Catatan & Riwayat Inventaris</h2>
                <p className="text-xs text-slate-500 mt-0.5">{selectedInvHistoryItem.inventoryCode} · {selectedInvHistoryItem.itemName} ({selectedInvHistoryItem.branch} - {selectedInvHistoryItem.room})</p>
              </div>
              <button type="button" onClick={() => setSelectedInvHistoryItem(null)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>

            <div className="mt-5 space-y-5">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                <h3 className="text-sm font-semibold text-slate-800">Tambah Catatan / Riwayat Baru</h3>
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const eventType = String(fd.get("eventType") || "Catatan Umum") as any;
                  const note = String(fd.get("note") || "").trim();
                  if (!note) return;
                  if (isLiveAdmin) {
                    addInventoryHistoryMutation.mutate({ inventoryId: selectedInvHistoryItem.id, eventType, note });
                  } else {
                    setToastMsg("Catatan ditambahkan (Demo).");
                    window.setTimeout(() => setToastMsg(""), 3000);
                    setNewInvNoteText("");
                  }
                }} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-slate-600 mb-1 block">Jenis Kegiatan / Status</label>
                      <select name="eventType" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400 font-medium">
                        <option value="Pemakaian">Pemakaian</option>
                        <option value="Perbaikan">Perbaikan</option>
                        <option value="Kerusakan">Kerusakan</option>
                        <option value="Pemindahan">Pemindahan</option>
                        <option value="Catatan Umum">Catatan Umum</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1 block">Detail Riwayat & Keterangan</label>
                    <textarea name="note" rows={3} required placeholder="Contoh: Diganti kabel power baru / Dipinjam untuk ibadah raya / Ditemukan kendala tombol power longgar..." className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-amber-400 bg-white" />
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" disabled={addInventoryHistoryMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252] text-xs">
                      {addInventoryHistoryMutation.isPending ? "Menyimpan..." : "Tambah Catatan"}
                    </Button>
                  </div>
                </form>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-800">Riwayat & Log Sebelumnya</h3>
                <div className="space-y-2.5">
                  {isLiveAdmin && inventoryHistoryQuery.isLoading ? (
                    <p className="text-xs text-slate-400 py-4 text-center">Memuat riwayat...</p>
                  ) : isLiveAdmin && (!inventoryHistoryQuery.data || inventoryHistoryQuery.data.length === 0) ? (
                    <p className="text-xs text-slate-400 py-4 text-center">Belum ada catatan riwayat untuk barang ini.</p>
                  ) : (
                    (isLiveAdmin ? (inventoryHistoryQuery.data ?? []) : []).map((h: any) => (
                      <div key={h.id} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-amber-800 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200">{h.eventType}</span>
                          <span className="text-slate-400">{new Date(h.createdAt).toLocaleString("id-ID")} · Oleh: {h.recordedBy}</span>
                        </div>
                        <p className="text-sm text-slate-700 mt-1 whitespace-pre-line">{h.note}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-amber-100 mt-6">
              <Button type="button" variant="outline" onClick={() => setSelectedInvHistoryItem(null)}>Tutup</Button>
            </div>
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
                setToastMsg("Barang diperbarui.");
                window.setTimeout(() => setToastMsg(""), 3000);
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
