import React, { useEffect, useState, useMemo } from "react";
import { useLocation } from "wouter";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { isStaffPortalRoute, isStaffSessionUser } from "@/lib/staffAccess";
import { getStaffOperationalItems, hasStaffRoomBookingAccess } from "@/lib/staffRoomBookingAccess";
import { getRoomBookingDetails, getRoomBookingEventLabel } from "@/lib/roomBookingDisplay";
import { RoomAvailabilitySearch } from "@/components/RoomAvailabilitySearch";
import { BrandLogo } from "@/components/BrandLogo";
import { formatKpiScore } from "@/lib/kpiDisplay";
import { taskPhotoPreviewUrl } from "@/lib/taskPhotoPreview";
import { CopyableEvidenceLink, TaskConversationPanel } from "@/components/TaskConversationPanel";
import { filterAndSortRoomBookings, getRoomBookingQueueCounts, type RoomBookingQueue, type RoomBookingSort } from "@/lib/roomBookingFilters";
import {
  formatStaffCalendarMonth,
  getStaffCalendarCells,
  getStaffCalendarMonthKey,
  getStaffCalendarRange,
  groupStaffRoomCalendarBookings,
  type StaffRoomCalendarBooking,
} from "@/lib/staffRoomCalendar";
import { groupStaffTasksByDate, type StaffTaskCalendarItem } from "@/lib/staffTaskCalendar";
import { completedTaskMatchesPeriod, formatPeriodLabel } from "@/lib/taskPeriod";
import { getTodayDateInputValue } from "@/lib/dateDefaults";
import { ATTENDANCE_FORMULA_DESCRIPTION, ATTENDANCE_UNMAPPED_DESCRIPTION, buildStaffAttendanceView } from "@/lib/attendanceDisplay";
import { normalizeAttendanceDate } from "@shared/attendancePolicy";
import { dedupeStaffProfiles } from "@/lib/staffDirectory";
import { getStaffTaskStatusLabel, matchesStaffTaskStatusFilter, STAFF_TASK_STATUS_FILTERS, type StaffTaskStatusFilter } from "@/lib/staffTaskStatusFilter";
import { getStaffTaskDepartmentOptions, getStaffTaskDepartmentValidationMessage, parseStaffTaskDepartmentId } from "@/lib/staffTaskRouting";
import { useAuth } from "@/_core/hooks/useAuth";
import { formatJakartaEventDateTime, getChecklistDisciplineStats, getEventChecklistCutoff, isEventChecklistSubmissionOpen } from "@shared/eventChecklistDiscipline";
import {
  Users,
  CalendarDays,
  FileText,
  Package,
  ClipboardList,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  LogOut,
  LogIn,
  Award,
  BarChart3,
  CalendarCheck,
  Search,
  Plus,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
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
  Briefcase,
  Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

const attendanceRows: any[] = [];
const weeklyBars: any[] = [];
const STAFF_ACCESS_SESSION_KEY = "attendance-staff-code-verified";

function LoginMockup() {
  const [, setLocation] = useLocation();
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const [accessCode, setAccessCode] = useState("");
  const [loginError, setLoginError] = useState("");

  const staffLoginMutation = trpc.attendance.staffLogin.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        if (role === "admin") {
          setLocation("/admin");
        } else {
          try {
            sessionStorage.setItem(STAFF_ACCESS_SESSION_KEY, "1");
          } catch {
            // sessionStorage may be unavailable in restricted browser contexts.
          }
          // Hard navigation ensures the newly-issued session cookie is read instead of reusing a stale auth.me cache.
          window.location.assign("/staff");
        }
      }
    },
    onError: (err) => {
      setLoginError(err.message || "Kode akses tidak valid atau belum terdaftar.");
    },
  });

  const submitLogin = () => {
    setLoginError("");
    if (role === "admin") {
      startLogin();
      return;
    }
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
              <div className="mx-auto flex h-16 w-24 items-center justify-center overflow-hidden rounded-2xl border border-amber-100 bg-white p-2 shadow-lg shadow-slate-900/10">
                <BrandLogo className="h-full w-full" />
              </div>
              <h1 className="mt-5 text-xl font-bold tracking-tight text-slate-950">Puri Intergen Church Work Force</h1>
              <p className="mt-1 text-sm font-semibold tracking-wide text-amber-800">Portal Staff</p>
              <p className="mt-1 text-xs text-slate-500">Absensi & Operasional Karyawan</p>
            </div>

            <div className="mt-8 space-y-6">
              <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
                <button type="button" onClick={() => {           setRole("staff"); setAccessCode(""); setLoginError(""); }} className={`rounded-xl py-2.5 text-xs font-semibold transition ${role === "staff" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
                  Portal Staff
                </button>
                <button type="button" onClick={() => {           setRole("admin"); setAccessCode(""); setLoginError(""); }} className={`rounded-xl py-2.5 text-xs font-semibold transition ${role === "admin" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
                  Portal Admin
                </button>
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="access-code">{role === "staff" ? "Kode akses staff" : "Akses Portal Admin"}</Label>
                  <div className="relative">
                    <Fingerprint className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input id="access-code" value={accessCode} onChange={(event) => setAccessCode(event.target.value)} placeholder={role === "staff" ? "Masukkan kode akses staff" : "Klik tombol untuk login dengan email kerja"} disabled={role === "admin"} className="h-12 border-slate-200 bg-white pl-10 focus-visible:ring-amber-500 disabled:cursor-not-allowed disabled:bg-slate-50" />
                  </div>
                </div>
                <Button type="button" onClick={submitLogin} disabled={staffLoginMutation.isPending} className="h-12 w-full bg-[#17233d] text-white hover:bg-[#223252]">
                  <LogIn className="mr-2 h-4 w-4" />
                  {role === "admin" ? "Login dengan email kerja" : staffLoginMutation.isPending ? "Memeriksa akses..." : "Masuk sebagai Staff"}
                  <ArrowRight className="ml-auto h-4 w-4" />
                </Button>
                <Button type="button" variant="outline" className="h-12 w-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={() => window.location.href = "/api/oauth/login"}>
                  Lanjutkan dengan email kerja
                </Button>
              </div>

              {loginError && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700" role="alert">{loginError}</div>}

              <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-5 text-xs text-slate-500">
                <span>Butuh bantuan akses?</span>
                <span className="font-medium text-amber-700">Hubungi Admin</span>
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
  if (status === "Tidak Hadir") return <Badge className="border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50">{status}</Badge>;
  return <Badge className="border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50">{status}</Badge>;
}

function StaffPortalDashboard() {
  const { user, loading: authLoading, logout } = useAuth();
  const isLive = Boolean(user) && !authLoading;
  const handleStaffLogout = async () => {
    try {
      sessionStorage.removeItem(STAFF_ACCESS_SESSION_KEY);
    } catch {
      // Ignore storage errors; the server logout still clears the session cookie.
    }
    try {
      await logout();
    } finally {
      window.location.href = "/";
    }
  };
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("Ringkasan");
  const [checklistNow, setChecklistNow] = useState(() => new Date());
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Tugas: true,
    Absensi: true,
    Operasional: true,
  });
  useEffect(() => {
    const timer = window.setInterval(() => setChecklistNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveSubmitted, setLeaveSubmitted] = useState(false);
  const [leaveStart, setLeaveStart] = useState("");
  const [leaveEnd, setLeaveEnd] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const [leaveError, setLeaveError] = useState("");
  const [attendanceMonth, setAttendanceMonth] = useState(() => getStaffCalendarMonthKey(new Date()));
  const [calendarMonth, setCalendarMonth] = useState(() => getStaffCalendarMonthKey(new Date()));
  const [historyStartDate, setHistoryStartDate] = useState(() => getStaffCalendarRange(getStaffCalendarMonthKey(new Date())).startDate);
  const [historyEndDate, setHistoryEndDate] = useState(() => getStaffCalendarRange(getStaffCalendarMonthKey(new Date())).endDate);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);
  const [selectedTaskCalendarDate, setSelectedTaskCalendarDate] = useState<string | null>(null);
  const utils = trpc.useUtils();
  const attendancePeriod = useMemo(() => getStaffCalendarRange(attendanceMonth), [attendanceMonth]);
  const attendanceQuery = trpc.attendance.getMyAttendance.useQuery(
    attendancePeriod,
    { enabled: isLive, retry: false, refetchOnWindowFocus: true, refetchOnMount: "always" },
  );

  const [hasSyncedInitialAttendanceMonth, setHasSyncedInitialAttendanceMonth] = useState(false);
  useEffect(() => {
    const rangeStart = attendanceQuery.data?.dateRange?.start;
    if (!attendanceQuery.data?.datasetAvailable || !rangeStart || hasSyncedInitialAttendanceMonth) return;
    const isoStart = normalizeAttendanceDate(rangeStart);
    if (!isoStart) return;
    const datasetMonth = isoStart.slice(0, 7);
    setAttendanceMonth(datasetMonth);
    setHasSyncedInitialAttendanceMonth(true);
  }, [attendanceQuery.data?.datasetAvailable, attendanceQuery.data?.dateRange?.start, hasSyncedInitialAttendanceMonth]);

  const leaveQuery = trpc.attendance.getLeaveRequests.useQuery(undefined, { enabled: isLive, retry: false });
  const itemRequestsQuery = trpc.attendance.getItemRequests.useQuery(undefined, { enabled: isLive, retry: false });
  const calendarRange = useMemo(() => getStaffCalendarRange(calendarMonth), [calendarMonth]);
  const roomCalendarQuery = trpc.roomBooking.listApprovedBookingsForCalendar.useQuery(calendarRange, {
    enabled: isLive,
    retry: false,
    refetchOnWindowFocus: true,
  });
  const roomCalendarBookings = (roomCalendarQuery.data ?? []) as StaffRoomCalendarBooking[];
  const roomCalendarByDate = useMemo(() => groupStaffRoomCalendarBookings(roomCalendarBookings), [roomCalendarBookings]);
  const calendarCells = useMemo(() => getStaffCalendarCells(calendarMonth), [calendarMonth]);
  const selectedCalendarBookings = selectedCalendarDate ? roomCalendarByDate.get(selectedCalendarDate) ?? [] : [];
  useEffect(() => {
    setSelectedCalendarDate(null);
    setSelectedTaskCalendarDate(null);
  }, [calendarMonth]);
  const taskCategoriesQuery = trpc.tasks.listCategories.useQuery(undefined, { enabled: isLive, retry: false });
  const taskDepartmentsQuery = trpc.tasks.listDepartments.useQuery(undefined, { enabled: isLive, retry: false });
  const taskListQuery = trpc.tasks.listTasks.useQuery(undefined, { enabled: isLive, retry: false, refetchOnWindowFocus: true });
  const [selectedTaskCategory, setSelectedTaskCategory] = useState("");
  const [selectedTaskSubCategory, setSelectedTaskSubCategory] = useState("");
  const [selectedTaskDepartment, setSelectedTaskDepartment] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState(() => getTodayDateInputValue());
  const [newTaskPriority, setNewTaskPriority] = useState<"Rendah" | "Sedang" | "Tinggi" | "Darurat">("Sedang");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [taskSubmittedMessage, setTaskSubmittedMessage] = useState("");
  const [taskErrorMessage, setTaskErrorMessage] = useState("");
  const [staffTaskStatusFilter, setStaffTaskStatusFilter] = useState<StaffTaskStatusFilter>("Aktif");

  const createTaskMutation = trpc.tasks.createTask.useMutation({
    onSuccess: async () => {
      setTaskSubmittedMessage("Selamat, tugas Anda telah berhasil dikirim.");
      setTaskErrorMessage("");
      setNewTaskTitle("");
      setNewTaskDescription("");
      setSelectedTaskCategory("");
      setSelectedTaskSubCategory("");
      setSelectedTaskDepartment("");
      setNewTaskDueDate(getTodayDateInputValue());
      await utils.tasks.listTasks.invalidate();
    },
    onError: (err) => {
      setTaskErrorMessage(err.message);
      setTaskSubmittedMessage("");
    },
  });

  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [activityDate, setActivityDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [activityTitle, setActivityTitle] = useState("");
  const [activityNotes, setActivityNotes] = useState("");
  const [selectedTaskForActivity, setSelectedTaskForActivity] = useState<number | "" >("");

  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [proofLinkDrafts, setProofLinkDrafts] = useState<Record<number, string>>({});

  const updateTaskDetailsMutation = trpc.tasks.updateTaskDetails.useMutation({
    onSuccess: async () => {
      setEditingTaskId(null);
      await utils.tasks.listTasks.invalidate();
    },
  });

  const submitTaskProofMutation = trpc.tasks.submitTaskProof.useMutation({
    onSuccess: async () => {
      await utils.tasks.listTasks.invalidate();
    },
  });

  const updateChecklistItemMutation = trpc.tasks.updateChecklistItem.useMutation({
    onSuccess: async () => {
      await utils.tasks.listTasks.invalidate();
    },
    onError: (error) => alert(error.message),
  });

  const submitDoneTaskMutation = trpc.tasks.submitDoneTask.useMutation({
    onSuccess: async () => {
      await utils.tasks.listTasks.invalidate();
    },
    onError: (error) => alert(error.message),
  });

  const addActivityMutation = trpc.tasks.addActivity.useMutation({
    onSuccess: async () => {
      setActivityTitle("");
      setActivityNotes("");
      alert("Aktivitas berhasil ditambahkan.");
      await utils.tasks.listTasks.invalidate();
    },
  });

  const staffAnnouncementsQuery = trpc.announcements.list.useQuery(undefined, { retry: false });
  const [chatTab, setChatTab] = useState<"general" | "private">("general");
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>("");
  const [chatInput, setChatInput] = useState("");
  const [floatingChatOpen, setFloatingChatOpen] = useState(false);
  const staffProfilesQuery = trpc.attendance.listStaffProfiles.useQuery(undefined, { enabled: isLive && chatTab === "private" });
  const staffList = useMemo(() => dedupeStaffProfiles(staffProfilesQuery.data ?? []), [staffProfilesQuery.data]);

  const handleSend = () => {
    if (!isLive || !chatInput.trim()) return;
    if (chatTab === "private" && !selectedRecipientId) {
      alert("Pilih rekan staff terlebih dahulu.");
      return;
    }
    if (isLive) {
      sendChatMutation.mutate({
        message: chatInput.trim(),
        isGeneral: chatTab === "general" ? 1 : 0,
        receiverId: chatTab === "private" ? selectedRecipientId : undefined,
      });
    }
  };
  const chatQuery = trpc.tasks.listChatMessages.useQuery(
    { isGeneral: chatTab === "general" ? 1 : 0, receiverId: chatTab === "private" ? selectedRecipientId : undefined },
    { enabled: isLive && (chatTab === "general" || (chatTab === "private" && !!selectedRecipientId)), refetchInterval: 3000 }
  );
  const sendChatMutation = trpc.tasks.sendChatMessage.useMutation({
    onSuccess: async () => {
      setChatInput("");
      await utils.tasks.listChatMessages.invalidate();
    },
  });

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

  const updateTaskStatusMutation = trpc.tasks.updateTaskStatus.useMutation({
    onSuccess: async () => {
      await utils.tasks.listTasks.invalidate();
    },
  });
  const attendanceView = useMemo(() => buildStaffAttendanceView(isLive ? attendanceQuery.data : undefined, attendancePeriod), [isLive, attendanceQuery.data, attendancePeriod]);
  const rows = useMemo(() => attendanceView.records.map(row => ({
    date: formatAttendanceDate(row.date),
    in: row.checkIn,
    out: row.checkOut,
    total: formatDuration(row.checkIn, row.checkOut),
    status: attendanceView.attendanceMatched ? row.status : "Belum terpetakan",
  })), [attendanceView.records, attendanceView.attendanceMatched]);
  const { presentDays, onTimeDays, lateDays, absentDays, incompleteDays: attentionDays, totalDays, attendanceRate, disciplineRate } = attendanceView;
  const staffTasks = (taskListQuery.data ?? []) as StaffTaskCalendarItem[];
  const filteredStaffTasks = useMemo(
    () => staffTasks.filter((task) => matchesStaffTaskStatusFilter(task.status, staffTaskStatusFilter)),
    [staffTasks, staffTaskStatusFilter],
  );
  const eventChecklistTasks = useMemo(
    () => staffTasks.filter((task) => (task.checklistItems?.length ?? 0) > 0),
    [staffTasks],
  );
  const checklistDiscipline = useMemo(
    () => getChecklistDisciplineStats(staffTasks, { now: checklistNow }),
    [staffTasks, checklistNow],
  );
  const historyPeriodValid = historyStartDate <= historyEndDate;
  const historyPeriodLabel = formatPeriodLabel(historyStartDate, historyEndDate);
  const completedTaskHistory = useMemo(() => {
    if (!historyPeriodValid) return [];
    return staffTasks
      .filter((task) => task.status === "Selesai" && completedTaskMatchesPeriod(task, historyStartDate, historyEndDate))
      .sort((a, b) => String(b.completedAt ?? b.finishedAt ?? b.dueDate ?? "").localeCompare(String(a.completedAt ?? a.finishedAt ?? a.dueDate ?? "")));
  }, [staffTasks, historyPeriodValid, historyStartDate, historyEndDate]);
  const kpiEligibleTasks = staffTasks.filter((task) => task.status !== "Tertunda");
  const kpiScoredTasks = kpiEligibleTasks.filter((task) => task.status === "Selesai" && task.kpiScore);
  const kpiAverage = kpiScoredTasks.length
    ? Number((kpiScoredTasks.reduce((sum, task) => sum + Number(String(task.kpiScore ?? "0").split("/")[0] || 0), 0) / kpiScoredTasks.length).toFixed(1))
    : 0;
  const qualityAverage = kpiScoredTasks.length
    ? Number((kpiScoredTasks.reduce((sum, task) => sum + Number(task.kpiQualityScore ?? 0), 0) / kpiScoredTasks.length).toFixed(1))
    : 0;
  const timelinessAverage = kpiScoredTasks.length
    ? Number((kpiScoredTasks.reduce((sum, task) => sum + Number(task.kpiTimelinessScore ?? task.kpiAccuracyScore ?? 0), 0) / kpiScoredTasks.length).toFixed(1))
    : 0;
  const responsivenessTasks = kpiScoredTasks.filter((task) => Number(task.kpiResponsivenessScore ?? 0) > 0);
  const documentationTasks = kpiScoredTasks.filter((task) => Number(task.kpiDocumentationScore ?? 0) > 0);
  const responsivenessAverage = responsivenessTasks.length
    ? Number((responsivenessTasks.reduce((sum, task) => sum + Number(task.kpiResponsivenessScore ?? 0), 0) / responsivenessTasks.length).toFixed(1))
    : 0;
  const documentationAverage = documentationTasks.length
    ? Number((documentationTasks.reduce((sum, task) => sum + Number(task.kpiDocumentationScore ?? 0), 0) / documentationTasks.length).toFixed(1))
    : 0;
  const earnedKpiPoints = kpiScoredTasks.reduce((sum, task) => sum + Number(String(task.kpiScore ?? "0").split("/")[0] || 0), 0);
  const displayName = attendanceQuery.data?.personName || user?.name || "Staff";
  const leaveBalance = attendanceQuery.data?.leaveBalance ?? 0;
  const liveRequests = leaveQuery.data ?? [];
  const approvedLeaveCount = liveRequests.filter((request: any) => request.status === "approved").length;
  const pendingLeaveCount = liveRequests.filter((request: any) => request.status === "pending").length;
  const itemRequests = itemRequestsQuery.data ?? [];
  const taskCategories = taskCategoriesQuery.data ?? [];
  const taskDepartments = getStaffTaskDepartmentOptions(taskDepartmentsQuery.data);
  const taskCalendarByDate = useMemo(() => groupStaffTasksByDate(staffTasks), [staffTasks]);
  const selectedTaskCalendarTasks = selectedTaskCalendarDate ? taskCalendarByDate.get(selectedTaskCalendarDate) ?? [] : [];
  const taskCategoryNames = Array.from(new Set(taskCategories.map((category: any) => category.categoryName)));
  const taskSubCategoryNames = taskCategories.filter((category: any) => category.categoryName === selectedTaskCategory && category.subCategoryName).map((category: any) => category.subCategoryName as string);
  const canManageInventory = attendanceQuery.data?.canManageInventory === true;
  const canManageRoomBooking = hasStaffRoomBookingAccess(attendanceQuery.data);
  const latestRequest = liveRequests[0];
  const requestStatus = latestRequest?.status || "none";
  const requestStatusLabel = requestStatus === "approved" ? "Disetujui Admin" : requestStatus === "rejected" ? "Ditolak Admin" : requestStatus === "pending" ? "Menunggu Persetujuan" : "Belum ada pengajuan";
  const requestPeriod = latestRequest ? `${latestRequest.startDate} s.d. ${latestRequest.endDate}` : "Belum ada pengajuan";
  const requestReason = latestRequest?.reason || "Belum ada pengajuan cuti.";
  const leaveDayCount = leaveStart && leaveEnd ? Math.max(1, Math.floor((Date.parse(leaveEnd) - Date.parse(leaveStart)) / 86400000) + 1) : 0;
  const liveProfileMapped = attendanceQuery.data?.profileMapped === true;
  const liveDatasetAvailable = attendanceQuery.data?.datasetAvailable === true;
  const liveAttendanceMatched = attendanceQuery.data?.attendanceMatched === true || (attendanceQuery.data?.attendanceMatched === undefined && attendanceView.presentDays > 0);

  const toggleGroup = (groupName: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  const navGroups = [
    {
      group: "Tugas",
      items: ["Tambah Tugas", "Daftar Tugas", "Checklist Acara", "Kalender Tugas"]
    },
    {
      group: "Absensi",
      items: ["Kehadiran", "Pengajuan Cuti", "Status Pengajuan"]
    },
    {
      group: "Operasional",
      items: getStaffOperationalItems(canManageRoomBooking)
    }
  ];

  const pendingCount = liveRequests.filter((r) => r.status === "pending").length;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(251,191,36,0.18),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(59,130,246,0.10),_transparent_26%),#fffdf8] font-sans text-slate-800">
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-amber-200/70 bg-white/80 px-4 shadow-[0_10px_30px_rgba(51,39,20,0.06)] backdrop-blur-xl sm:px-8">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="rounded-lg p-2 text-slate-600 hover:bg-amber-100/50 xl:hidden">
            <Users className="h-5 w-5" />
          </button>
          <div className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-100 bg-white/85 p-1.5">
            <BrandLogo className="h-full w-full" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold tracking-tight text-slate-900">Puri Intergen Church Work Force</h1>
            <p className="text-[11px] font-medium text-amber-800">Portal Staff</p>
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
          <Button type="button" variant="outline" onClick={() => { void handleStaffLogout(); }} disabled={authLoading} className="border-amber-200 bg-white/70 px-3 text-slate-700 hover:bg-amber-50" aria-label="Keluar dari Portal Staff">
            <LogOut className="mr-1.5 h-4 w-4" /><span className="hidden sm:inline">Keluar</span>
          </Button>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside className={`fixed inset-y-0 left-0 z-50 w-72 transform overflow-y-auto border-r border-amber-200/70 bg-white/85 p-6 shadow-[12px_0_35px_rgba(51,39,20,0.05)] backdrop-blur-xl transition-transform duration-200 xl:sticky xl:top-16 xl:h-[calc(100vh-4rem)] xl:translate-x-0 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center justify-between pb-6 xl:hidden">
            <span className="font-bold text-slate-900">Menu Navigasi</span>
            <button type="button" onClick={() => setMobileMenuOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
          </div>

          <nav className="space-y-4">
            <button type="button" onClick={() => { setActiveNav("Ringkasan"); setMobileMenuOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${activeNav === "Ringkasan" ? "bg-[#17233d] text-white shadow-md shadow-slate-900/10" : "text-slate-700 hover:bg-amber-100/50"}`}>
              <ClipboardList className="h-4 w-4" /> Ringkasan
            </button>
            <button type="button" onClick={() => { setActiveNav("Chat"); setMobileMenuOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${activeNav === "Chat" ? "bg-[#17233d] text-white shadow-md shadow-slate-900/10" : "text-slate-700 hover:bg-amber-100/50"}`}>
              <MessageSquare className="h-4 w-4" /> Chat (Forum & Pribadi)
            </button>

            {navGroups.map((group) => {
              const isOpen = openGroups[group.group] ?? true;
              return (
                <div key={group.group} className="rounded-2xl border border-amber-100/90 bg-white/75 p-2 shadow-sm">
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
        </aside>

        <main className="flex-1 p-4 sm:p-8">
          {isLive && liveDatasetAvailable && !liveAttendanceMatched && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">Dataset absensi sudah tersedia, tetapi belum ada baris yang cocok dengan profil Anda.</p>
                <p className="mt-1 text-xs leading-5 text-amber-800">{ATTENDANCE_UNMAPPED_DESCRIPTION}</p><p className="mt-1 text-xs leading-5 text-amber-800">Sistem sudah mencoba mencocokkan Person ID dan nama staff. Minta Admin memastikan nama pada profil sama dengan nama di CSV, lalu unggah ulang dataset bila diperlukan.</p>
              </div>
            </div>
          )}
          {activeNav === "Tambah Tugas" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader><CardTitle className="text-base text-slate-900">Tambah Tugas Baru</CardTitle><p className="mt-1 text-xs text-slate-500">Isi detail pekerjaan, kategori, estimasi tanggal selesai, dan tingkat prioritas.</p></CardHeader>
                <CardContent className="space-y-4 p-6">
                  {taskSubmittedMessage && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
                      {taskSubmittedMessage}
                    </div>
                  )}
                  {taskErrorMessage && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
                      {taskErrorMessage}
                    </div>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2"><Label>Nama Tugas</Label><Input value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder="Contoh: Penyusunan Laporan Bulanan PIC" className="h-11 border-slate-200" /></div>
                    <div className="space-y-2">
                      <Label htmlFor="staff-task-category">Kategori</Label>
                      <select id="staff-task-category" value={selectedTaskCategory} onChange={(event) => { setSelectedTaskCategory(event.target.value); setSelectedTaskSubCategory(""); }} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none">
                        <option value="">Pilih kategori</option>
                        {taskCategoryNames.map((categoryName) => <option key={categoryName} value={categoryName}>{categoryName}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="staff-task-subcategory">Sub Kategori</Label>
                      <select id="staff-task-subcategory" value={selectedTaskSubCategory} onChange={(event) => setSelectedTaskSubCategory(event.target.value)} disabled={!selectedTaskCategory} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none disabled:cursor-not-allowed disabled:bg-slate-50">
                        <option value="">{selectedTaskCategory ? "Pilih sub kategori" : "Pilih kategori terlebih dahulu"}</option>
                        {taskSubCategoryNames.map((subCategoryName) => <option key={subCategoryName} value={subCategoryName}>{subCategoryName}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2"><Label>Estimasi Tanggal Selesai</Label><Input type="date" value={newTaskDueDate} onChange={(e) => setNewTaskDueDate(e.target.value)} className="h-11 border-slate-200" /></div>
                    <div className="space-y-2">
                      <Label htmlFor="staff-task-department">Bagian / Bidang Tujuan Review</Label>
                      <select id="staff-task-department" value={selectedTaskDepartment} onChange={(event) => setSelectedTaskDepartment(event.target.value)} className="h-11 w-full rounded-xl border border-amber-200 bg-amber-50/40 px-3 text-sm text-slate-700 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200">
                        <option value="">Pilih Bagian/Bidang reviewer</option>
                        {taskDepartments.map((department: any) => <option key={department.id} value={String(department.id)}>{department.name}</option>)}
                      </select>
                      <p className="text-[11px] text-slate-500">Tugas yang dikirim akan masuk ke antrean review Admin yang memiliki akses Bagian ini.</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Tingkat Prioritas</Label>
                      <select value={newTaskPriority} onChange={(e) => setNewTaskPriority(e.target.value as any)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none">
                        <option value="Tinggi">Tinggi</option>
                        <option value="Sedang">Sedang</option>
                        <option value="Rendah">Rendah</option>
                        <option value="Darurat">Darurat</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2 space-y-2"><Label>Deskripsi Pekerjaan</Label><textarea value={newTaskDescription} onChange={(e) => setNewTaskDescription(e.target.value)} placeholder="Tuliskan rincian tugas secara lengkap..." className="min-h-28 w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none" /></div>
                  </div>
                  <Button type="button" onClick={() => {
                    if (!newTaskTitle.trim()) {
                      setTaskErrorMessage("Nama tugas wajib diisi.");
                      return;
                    }
                    if (!selectedTaskCategory) {
                      setTaskErrorMessage("Pilih kategori terlebih dahulu.");
                      return;
                    }
                    const departmentValidationMessage = getStaffTaskDepartmentValidationMessage(selectedTaskDepartment);
                    const departmentId = parseStaffTaskDepartmentId(selectedTaskDepartment);
                    if (departmentValidationMessage || departmentId === null) {
                      setTaskErrorMessage(departmentValidationMessage || "Bagian/Bidang tujuan review tidak valid.");
                      return;
                    }
                    const matchedCat = taskCategories.find((c: any) => c.categoryName === selectedTaskCategory && (selectedTaskSubCategory ? c.subCategoryName === selectedTaskSubCategory : !c.subCategoryName));
                    const categoryId = matchedCat ? matchedCat.id : taskCategories[0]?.id || 1;
                    const fullDesc = selectedTaskSubCategory ? `[Sub: ${selectedTaskSubCategory}] ${newTaskDescription}` : newTaskDescription;
                    createTaskMutation.mutate({
                      title: newTaskTitle.trim(),
                      description: fullDesc,
                      categoryId,
                      departmentId,
                      dueDate: newTaskDueDate || getTodayDateInputValue(),
                      priority: newTaskPriority,
                    });
                  }} disabled={createTaskMutation.isPending} className="mt-2 bg-[#17233d] text-white hover:bg-[#223252]">
                    {createTaskMutation.isPending ? "Mengirim..." : "Kirim Tugas"}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}



          {activeNav === "Daftar Tugas" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base text-slate-900">Daftar Tugas Saya</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Ubah status tugas, edit detail, tambahkan catatan, dan upload foto bukti pengerjaan.</p>
                  </div>
                  <div className="flex flex-col gap-2 sm:items-end">
                    <label className="text-[11px] font-semibold text-slate-600" htmlFor="staff-task-status-filter">Filter status pekerjaan</label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select id="staff-task-status-filter" value={staffTaskStatusFilter} onChange={(event) => setStaffTaskStatusFilter(event.target.value as StaffTaskStatusFilter)} className="h-10 min-w-52 rounded-xl border border-amber-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100">
                        {STAFF_TASK_STATUS_FILTERS.map((option) => {
                          const count = staffTasks.filter((task) => matchesStaffTaskStatusFilter(task.status, option.value)).length;
                          return <option key={option.value} value={option.value}>{option.label} ({count})</option>;
                        })}
                      </select>
                      <Button type="button" onClick={() => setActiveNav("Tambah Tugas")} className="bg-[#17233d] text-white">Tambah Tugas</Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {taskListQuery.isLoading ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">Memuat daftar tugas...</div>
                  ) : filteredStaffTasks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">Tidak ada tugas dengan filter “{STAFF_TASK_STATUS_FILTERS.find((option) => option.value === staffTaskStatusFilter)?.label ?? staffTaskStatusFilter}”.</div>
                  ) : (
                    <div className="grid gap-4">
                      {filteredStaffTasks.map((task) => {
                        const statusColor = task.status === "Selesai" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : task.status === "Sedang Dikerjakan" ? "border-blue-200 bg-blue-50 text-blue-800" : task.status === "Tertunda" ? "border-slate-200 bg-slate-100 text-slate-600" : "border-amber-200 bg-amber-50 text-amber-800";
                        const isEditing = editingTaskId === task.id;
                        const hasEventChecklist = (task.checklistItems?.length ?? 0) > 0 && Boolean(task.eventAt);
                        const eventChecklistOpen = isEventChecklistSubmissionOpen(task, checklistNow);
                        const eventChecklistCutoff = getEventChecklistCutoff(task.eventAt);
                        const checklistInteractionLocked = hasEventChecklist && !eventChecklistOpen;
                        return (
                          <div key={task.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                            {isEditing ? (
                              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                                <p className="text-xs font-bold text-slate-900">Edit Tugas</p>
                                <div className="grid gap-3 sm:grid-cols-2">
                                  <div className="sm:col-span-2"><Label className="text-xs">Nama Tugas</Label><Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} /></div>
                                  <div className="sm:col-span-2"><Label className="text-xs">Deskripsi</Label><textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} className="min-h-20 w-full rounded-lg border border-slate-200 bg-white p-2 text-xs" /></div>
                                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 sm:col-span-2">
                                    <span className="font-semibold text-slate-700">Estimasi selesai:</span> {task.dueDate || "Belum ditentukan"} · <span className="font-semibold text-slate-700">Prioritas:</span> {task.priority || "Sedang"}
                                    <p className="mt-1 text-[11px] text-slate-500">Tanggal estimasi dan prioritas hanya dapat diubah melalui Portal Admin.</p>
                                  </div>
                                </div>
                                <div className="flex gap-2 pt-2">
                                  <Button size="sm" className="bg-[#17233d] text-white" onClick={() => {
                                    updateTaskDetailsMutation.mutate({
                                      id: task.id,
                                      title: editTitle,
                                      description: editDescription,
                                    });
                                  }}>Simpan</Button>
                                  <Button size="sm" variant="outline" onClick={() => setEditingTaskId(null)}>Batal</Button>
                                </div>
                              </div>
                            ) : (
                              <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.9fr)]">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="min-w-0 break-words font-semibold text-slate-900">{task.title}</span>
                                    <Badge className={statusColor}>{getStaffTaskStatusLabel(task.status)}</Badge>
                                    {task.isRecurring === 1 && <Badge variant="outline" className="text-amber-700 border-amber-300">Rutin</Badge>}
                                  </div>
                                  {task.description && <p className="text-xs leading-5 text-slate-600">{task.description}</p>}
                                  <p className="text-[11px] text-slate-400">Deadline: {task.dueDate} · Prioritas: <span className="font-semibold text-slate-700">{task.priority}</span>{task.status === "Tertunda" && <span className="ml-2 font-medium text-amber-800">(Tertunda - Tidak masuk hitungan KPI)</span>}</p>
                                  {hasEventChecklist && <p className={`mt-1 text-[11px] font-medium ${eventChecklistOpen ? "text-violet-700" : "text-rose-700"}`}>Acara: {formatJakartaEventDateTime(task.eventAt)} · Batas bukti: {eventChecklistCutoff ? formatJakartaEventDateTime(eventChecklistCutoff) : "-"}{checklistInteractionLocked ? " · Pengumpulan ditutup" : ""}</p>}
                                  {task.adminReviewNotes && <p className="mt-1 text-xs text-amber-800 bg-amber-50 p-2 rounded-lg">Catatan: {task.adminReviewNotes}</p>}
                                  {Array.isArray((task as any).checklistItems) && (task as any).checklistItems.length > 0 && (
                                    <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50/50 p-3">
                                      <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-violet-950">Checklist kebutuhan acara</span><span className="text-[10px] text-violet-700">{(task as any).checklistItems.filter((item: any) => item.status === "Ready").length}/{(task as any).checklistItems.length} Ready</span></div>
                                      <div className="mt-2 space-y-2">{(task as any).checklistItems.map((item: any) => <div key={item.id} className="flex flex-col gap-2 rounded-lg border border-violet-100 bg-white p-2.5 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="min-w-0"><p className="text-xs font-medium text-slate-900">{item.itemName}</p><p className="text-[10px] text-slate-500">{item.categoryName}{item.subCategoryName ? ` · ${item.subCategoryName}` : ""}</p></div>
                                        <div className="flex shrink-0 gap-1"><Button type="button" size="sm" variant="outline" disabled={checklistInteractionLocked || updateChecklistItemMutation.isPending || task.status === "Submit Done" || task.status === "Selesai"} className={`h-7 px-2 text-[10px] ${item.status === "Ready" ? "border-emerald-300 bg-emerald-50 text-emerald-700" : ""}`} onClick={() => updateChecklistItemMutation.mutate({ id: item.id, status: "Ready" })}>Ready</Button><Button type="button" size="sm" variant="outline" disabled={checklistInteractionLocked || updateChecklistItemMutation.isPending || task.status === "Submit Done" || task.status === "Selesai"} className={`h-7 px-2 text-[10px] ${item.status === "Tidak Ready" ? "border-rose-300 bg-rose-50 text-rose-700" : ""}`} onClick={() => updateChecklistItemMutation.mutate({ id: item.id, status: "Tidak Ready" })}>Tidak Ready</Button></div>
                                      </div>)}</div>
                                    </div>
                                  )}
                                  {task.proofPhotoUrl && (
                                    <div className="mt-2 space-y-2">
                                      <span className="text-[11px] font-medium text-emerald-700">Link bukti tersimpan</span>
                                      <CopyableEvidenceLink value={task.proofPhotoUrl} />
                                      {taskPhotoPreviewUrl(task.proofPhotoUrl) && <a href={taskPhotoPreviewUrl(task.proofPhotoUrl) ?? undefined} target="_blank" rel="noopener noreferrer" className="text-[10px] text-amber-700 underline hover:text-amber-900">Buka link bukti ↗</a>}
                                    </div>
                                  )}

                                  {/* Sub-aktivitas bertingkat */}
                                  <div className="mt-3 rounded-xl border border-amber-200/60 bg-amber-50/30 p-3 space-y-3">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-semibold text-slate-800">Riwayat Aktivitas / Progress ({task.activities?.length || 0})</span>
                                      <Button size="sm" variant="outline" className="h-7 text-xs border-amber-300 text-amber-900 bg-amber-50" onClick={() => {
                                        setSelectedTaskForActivity(selectedTaskForActivity === task.id ? "" : task.id);
                                      }}>
                                        {selectedTaskForActivity === task.id ? "Tutup Form" : "+ Tambah Aktivitas"}
                                      </Button>
                                    </div>

                                    {selectedTaskForActivity === task.id && (
                                      <div className="space-y-2 rounded-lg border border-amber-200 bg-white p-3 shadow-2xs">
                                        <p className="text-xs font-bold text-slate-900">Tambah Progress / Aktivitas Baru</p>
                                        <div className="grid gap-2 sm:grid-cols-2">
                                          <div>
                                            <Label className="text-[11px]">Tanggal</Label>
                                            <Input type="date" value={activityDate} onChange={(e) => setActivityDate(e.target.value)} className="h-8 text-xs" />
                                          </div>
                                          <div>
                                            <Label className="text-[11px]">Judul Aktivitas</Label>
                                            <Input value={activityTitle} onChange={(e) => setActivityTitle(e.target.value)} placeholder="Misal: Meeting koordinasi tahap 1" className="h-8 text-xs" />
                                          </div>
                                          <div className="sm:col-span-2">
                                            <Label className="text-[11px]">Keterangan / Notes</Label>
                                            <textarea value={activityNotes} onChange={(e) => setActivityNotes(e.target.value)} placeholder="Tuliskan detail progress..." className="min-h-16 w-full rounded-md border border-slate-200 p-2 text-xs" />
                                          </div>
                                        </div>
                                        <div className="flex justify-end gap-2 pt-1">
                                          <Button size="sm" className="h-7 bg-[#17233d] text-white text-xs" onClick={() => {
                                            if (!activityTitle.trim()) {
                                              alert("Judul aktivitas wajib diisi.");
                                              return;
                                            }
                                            addActivityMutation.mutate({
                                              taskId: task.id,
                                              activityDate,
                                              activityTitle: activityTitle.trim(),
                                              notes: activityNotes.trim(),
                                            }, {
                                              onSuccess: () => {
                                                setActivityTitle("");
                                                setActivityNotes("");
                                                setSelectedTaskForActivity("");
                                              }
                                            });
                                          }}>Simpan Aktivitas</Button>
                                        </div>
                                      </div>
                                    )}

                                    {task.activities && task.activities.length > 0 ? (
                                      <div className="space-y-1.5 pt-1">
                                        {task.activities.map((act: any) => (
                                          <div key={act.id} className="flex items-start justify-between rounded-lg bg-white p-2 border border-slate-200/85 text-xs shadow-2xs">
                                            <div>
                                              <p className="font-semibold text-slate-900">{act.activityTitle}</p>
                                              {act.notes && <p className="text-slate-600 mt-0.5">{act.notes}</p>}
                                            </div>
                                            <span className="text-[10px] text-slate-400">{act.activityDate}</span>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-[11px] text-slate-500 italic">Belum ada aktivitas bertingkat yang ditambahkan untuk tugas ini.</p>
                                    )}
                                  </div>
                                  <TaskConversationPanel taskId={task.id} className="mt-3" />
                                </div>
                                <div className="flex min-w-0 flex-col gap-3">
                                  <Button size="sm" variant="outline" className="border-slate-200 text-slate-700" onClick={() => {
                                    setEditingTaskId(task.id);
                                    setEditTitle(task.title);
                                    setEditDescription(task.description || "");
                                  }}>Edit</Button>


                                  <div className="w-full min-w-0 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                                    <Label className="text-[11px] font-semibold text-amber-950">Foto kondisi nyata / link bukti</Label>
                                    <div className="mt-2 rounded-lg border border-dashed border-amber-300 bg-white p-2.5">
                                      <Input type="file" accept="image/*" className="h-9 cursor-pointer text-xs" disabled={checklistInteractionLocked || submitTaskProofMutation.isPending} onChange={(event) => {
                                        const file = event.target.files?.[0];
                                        if (!file) return;
                                        if (!file.type.startsWith("image/")) { alert("Pilih file foto/gambar."); return; }
                                        if (file.size > 8 * 1024 * 1024) { alert("Ukuran foto maksimal 8 MB."); return; }
                                        const reader = new FileReader();
                                        reader.onload = () => {
                                          const value = String(reader.result ?? "");
                                          if (value) submitTaskProofMutation.mutate({ id: task.id, proofPhotoUrl: value });
                                        };
                                        reader.readAsDataURL(file);
                                        event.target.value = "";
                                      }} />
                                      <p className="mt-1 text-[10px] text-slate-500">Unggah foto kondisi real. Foto tersimpan aman dan menjadi syarat submit tugas.</p>
                                    </div>
                                    <div className="mt-2 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
                                      <Input
                                        value={proofLinkDrafts[task.id] ?? task.proofPhotoUrl ?? ""}
                                        onChange={(event) => setProofLinkDrafts((current) => ({ ...current, [task.id]: event.target.value }))}
                                        placeholder="Tempel link bukti di sini"
                                        disabled={checklistInteractionLocked}
                                        className="h-8 min-w-0 flex-1 bg-white text-xs"
                                      />
                                      <Button
                                        type="button"
                                        size="sm"
                                        className="h-8 bg-amber-700 text-xs text-white hover:bg-amber-800"
                                        disabled={checklistInteractionLocked || submitTaskProofMutation.isPending || !(proofLinkDrafts[task.id] ?? task.proofPhotoUrl ?? "").trim()}
                                        onClick={() => submitTaskProofMutation.mutate({ id: task.id, proofPhotoUrl: (proofLinkDrafts[task.id] ?? task.proofPhotoUrl ?? "").trim() })}
                                      >
                                        {submitTaskProofMutation.isPending && (submitTaskProofMutation.variables as any)?.id === task.id ? "Menyimpan..." : "Simpan Link"}
                                      </Button>
                                    </div>
                                    <p className={`mt-1 text-[10px] ${checklistInteractionLocked ? "font-medium text-rose-700" : "text-slate-500"}`}>{checklistInteractionLocked ? "Pengumpulan bukti sudah ditutup 30 menit sebelum acara." : "Link disimpan sesuai yang Anda masukkan. Salah satu bukti wajib tersedia sebelum tugas dikirim untuk review."}</p>
                                  </div>

                                  {task.status !== "Sedang Dikerjakan" && task.status !== "Selesai" && task.status !== "Submit Done" && (
                                    <Button type="button" size="sm" variant="outline" disabled={checklistInteractionLocked} className="border-blue-200 bg-blue-50/50 text-blue-700 hover:bg-blue-100" onClick={() => updateTaskStatusMutation.mutate({ id: task.id, status: "Sedang Dikerjakan" })}>
                                      Mulai
                                    </Button>
                                  )}

                                  {task.status !== "Selesai" && task.status !== "Submit Done" && (
                                    <Button type="button" size="sm" className="bg-emerald-700 text-white hover:bg-emerald-800" disabled={checklistInteractionLocked || submitDoneTaskMutation.isPending} onClick={() => submitDoneTaskMutation.mutate({ id: task.id })}>
                                      Selesai
                                    </Button>
                                  )}

                                  {(task.status === "Selesai" || task.status === "Submit Done") && (
                                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                                      {task.status === "Selesai" ? "Telah Disetujui & Selesai" : "Menunggu Review Atasan"}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Checklist Acara" && (
            <div className="space-y-6">
              <Card className="border-violet-200 bg-white/90 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-col gap-3 border-b border-violet-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div><CardTitle className="flex items-center gap-2 text-base text-slate-900"><CheckCircle2 className="h-5 w-5 text-violet-700" />Checklist Acara Saya</CardTitle><p className="mt-1 text-xs leading-5 text-slate-500">Berisi bagian acara yang Admin tugaskan khusus kepada Anda. Lengkapi semua item sebagai Ready, unggah foto kondisi nyata, lalu kirim untuk review.</p></div>
                  <div className="flex flex-wrap gap-2"><Badge className="w-fit border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-50">{eventChecklistTasks.length} penugasan checklist</Badge><Badge className={`w-fit ${checklistDiscipline.needsAttention ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>Disiplin: {checklistDiscipline.percent === null ? "Belum ada data" : `${checklistDiscipline.percent}% (${checklistDiscipline.timely}/${checklistDiscipline.total})`}</Badge></div>
                </CardHeader>
                <CardContent className="space-y-4 pt-5">
                  {eventChecklistTasks.length === 0 ? <div className="rounded-xl border border-dashed border-violet-200 bg-violet-50/40 p-8 text-center"><CheckCircle2 className="mx-auto h-9 w-9 text-violet-300" /><p className="mt-3 text-sm font-medium text-slate-700">Belum ada checklist acara untuk Anda.</p><p className="mt-1 text-xs text-slate-500">Checklist akan muncul otomatis ketika Admin menugaskan bagian acara kepada Anda.</p></div> : eventChecklistTasks.map((task) => {
                    const checklistItems = task.checklistItems ?? [];
                    const readyCount = checklistItems.filter((item) => item.status === "Ready").length;
                    const taskFinalized = task.status === "Selesai" || task.status === "Submit Done";
                    const hasEventTime = Boolean(task.eventAt);
                    const eventOpen = isEventChecklistSubmissionOpen(task, checklistNow);
                    const cutoff = getEventChecklistCutoff(task.eventAt);
                    const interactionLocked = hasEventTime && !eventOpen;
                    return <div key={task.id} className="rounded-2xl border border-violet-200 bg-violet-50/35 p-4 shadow-sm">
                      <div className="flex flex-col gap-3 border-b border-violet-100 pb-3 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-base font-semibold text-slate-950">{task.title}</p>{task.description && <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-600">{task.description}</p>}<p className="mt-2 text-[11px] text-slate-500">Deadline: {task.dueDate} · {readyCount}/{checklistItems.length} item siap</p>{hasEventTime ? <p className={`mt-1 text-[11px] font-medium ${eventOpen ? "text-violet-700" : "text-rose-700"}`}>Acara {formatJakartaEventDateTime(task.eventAt)} · Batas kumpul {cutoff ? formatJakartaEventDateTime(cutoff) : "-"}{interactionLocked ? " · Pengumpulan ditutup" : ""}</p> : <p className="mt-1 text-[11px] text-amber-700">Jam acara belum ditentukan untuk checklist lama.</p>}</div><Badge className={taskFinalized ? "w-fit border-emerald-200 bg-emerald-50 text-emerald-700" : "w-fit border-violet-200 bg-white text-violet-700"}>{task.status === "Submit Done" ? "Menunggu Review" : task.status}</Badge></div>
                      <div className="mt-3 grid gap-2">{checklistItems.map((item) => <div key={item.id} className="flex flex-col gap-2 rounded-xl border border-violet-100 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-medium text-slate-900">{item.itemName}</p><p className="mt-0.5 text-[11px] text-slate-500">{item.categoryName}{item.subCategoryName ? ` · ${item.subCategoryName}` : ""}</p></div><div className="flex gap-2"><Button type="button" size="sm" variant="outline" disabled={interactionLocked || taskFinalized || updateChecklistItemMutation.isPending} className={`h-8 ${item.status === "Ready" ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-slate-200"}`} onClick={() => updateChecklistItemMutation.mutate({ id: item.id, status: "Ready" })}>Ready</Button><Button type="button" size="sm" variant="outline" disabled={interactionLocked || taskFinalized || updateChecklistItemMutation.isPending} className={`h-8 ${item.status === "Tidak Ready" ? "border-rose-300 bg-rose-50 text-rose-700" : "border-slate-200"}`} onClick={() => updateChecklistItemMutation.mutate({ id: item.id, status: "Tidak Ready" })}>Tidak Ready</Button></div></div>)}</div>
                      {!taskFinalized && <div className="mt-4 grid gap-3 border-t border-violet-100 pt-4 lg:grid-cols-[minmax(0,1fr)_auto]"><div className="rounded-xl border border-dashed border-violet-300 bg-white p-3"><Label className="text-xs font-semibold text-violet-950">Foto kondisi nyata *</Label><Input type="file" accept="image/*" className="mt-2 h-9 cursor-pointer text-xs" disabled={interactionLocked || submitTaskProofMutation.isPending} onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (!file.type.startsWith("image/")) { alert("Pilih file foto/gambar."); return; } if (file.size > 8 * 1024 * 1024) { alert("Ukuran foto maksimal 8 MB."); return; } const reader = new FileReader(); reader.onload = () => { const result = String(reader.result ?? ""); if (result) submitTaskProofMutation.mutate({ id: task.id, proofPhotoUrl: result }); }; reader.readAsDataURL(file); event.target.value = ""; }} /><div className="mt-2 flex flex-col gap-2 sm:flex-row"><Input value={proofLinkDrafts[task.id] ?? task.proofPhotoUrl ?? ""} onChange={(event) => setProofLinkDrafts((current) => ({ ...current, [task.id]: event.target.value }))} placeholder="Atau tempel link foto bukti" disabled={interactionLocked} className="h-8 bg-white text-xs" /><Button type="button" size="sm" variant="outline" disabled={interactionLocked || submitTaskProofMutation.isPending || !(proofLinkDrafts[task.id] ?? task.proofPhotoUrl ?? "").trim()} onClick={() => submitTaskProofMutation.mutate({ id: task.id, proofPhotoUrl: (proofLinkDrafts[task.id] ?? task.proofPhotoUrl ?? "").trim() })}>Simpan Link</Button></div>{interactionLocked && <p className="mt-2 text-[11px] font-medium text-rose-700">Pengumpulan bukti sudah ditutup 30 menit sebelum acara.</p>}</div><div className="flex flex-col justify-end gap-2"><Button type="button" variant="outline" className="border-violet-200 text-violet-800" onClick={() => setActiveNav("Daftar Tugas")}>Buka detail tugas</Button><Button type="button" className="bg-emerald-700 text-white hover:bg-emerald-800" disabled={interactionLocked || submitDoneTaskMutation.isPending} onClick={() => submitDoneTaskMutation.mutate({ id: task.id })}>Kirim untuk Review</Button></div></div>}
                      {taskFinalized && <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">{task.status === "Selesai" ? "Checklist telah disetujui Admin." : "Checklist sudah dikirim dan sedang menunggu review Admin."}</p>}
                    </div>;
                  })}
                </CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Kalender Tugas" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base text-slate-900"><CalendarDays className="h-5 w-5 text-amber-700" />Kalender Tugas Saya</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Deadline tugas yang ditugaskan kepada {displayName} dalam tampilan bulanan.</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-100 bg-amber-50/60 p-1 sm:justify-start">
                    <Button type="button" variant="outline" className="h-8 w-8 border-transparent bg-transparent p-0 text-slate-600 hover:bg-white" onClick={() => {
                      const [year, month] = calendarMonth.split("-").map(Number);
                      setCalendarMonth(getStaffCalendarMonthKey(new Date(year, month - 2, 1)));
                    }} aria-label="Bulan tugas sebelumnya"><ChevronLeft className="h-4 w-4" /></Button>
                    <span className="min-w-36 text-center text-sm font-semibold capitalize text-slate-800">{formatStaffCalendarMonth(calendarMonth)}</span>
                    <Button type="button" variant="outline" className="h-8 w-8 border-transparent bg-transparent p-0 text-slate-600 hover:bg-white" onClick={() => {
                      const [year, month] = calendarMonth.split("-").map(Number);
                      setCalendarMonth(getStaffCalendarMonthKey(new Date(year, month, 1)));
                    }} aria-label="Bulan tugas berikutnya"><ChevronRight className="h-4 w-4" /></Button>
                  </div>
                </CardHeader>
                <CardContent className="p-4 sm:p-5">
                  {taskListQuery.isLoading ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">Memuat kalender tugas...</div>
                  ) : taskListQuery.isError ? (
                    <div className="rounded-xl border border-dashed border-rose-200 bg-rose-50/50 p-8 text-center text-sm text-rose-700">Kalender tugas belum dapat dimuat. Silakan coba lagi beberapa saat.</div>
                  ) : (
                    <>
                      <div className="grid grid-cols-7 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                        {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((dayName) => <div key={dayName} className="bg-slate-50 px-1 py-2 text-center text-[10px] font-bold uppercase tracking-wide text-slate-500 sm:px-2">{dayName}</div>)}
                        {calendarCells.map((cell, index) => {
                          if (!cell) return <div key={`task-empty-${index}`} className="min-h-24 border-t border-slate-200 bg-slate-50/70" />;
                          const dayTasks = taskCalendarByDate.get(cell.key) ?? [];
                          const isSelected = selectedTaskCalendarDate === cell.key;
                          return (
                            <button key={`task-${cell.key}`} type="button" onClick={() => setSelectedTaskCalendarDate(cell.key)} className={`min-h-24 border-t border-slate-200 bg-white p-1.5 text-left align-top transition hover:bg-amber-50 sm:p-2 ${isSelected ? "relative z-10 bg-amber-50 ring-2 ring-inset ring-amber-500" : ""}`} aria-label={`Lihat tugas ${cell.key}`}>
                              <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold ${dayTasks.length > 0 ? "bg-amber-100 text-amber-900" : "text-slate-500"}`}>{cell.day}</span>
                              <div className="mt-1 space-y-1">
                                {dayTasks.slice(0, 2).map((task) => {
                                  const statusClass = task.status === "Selesai" ? "bg-emerald-50 text-emerald-700" : task.status === "Tertunda" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-800";
                                  return <div key={task.id} className={`truncate rounded-md px-1.5 py-1 text-[10px] font-medium leading-tight ${statusClass}`} title={`${task.title} — ${task.status}`}><span className="block truncate">{task.title}</span><span className="block truncate opacity-75">{task.isRecurring === 1 ? "Rutin · " : ""}{task.status}</span></div>;
                                })}
                                {dayTasks.length > 2 && <span className="block px-1 text-[10px] font-semibold text-amber-700">+{dayTasks.length - 2} tugas</span>}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Detail tugas pada tanggal</p>
                        {!selectedTaskCalendarDate ? (
                          <p className="mt-2 text-sm text-slate-500">Pilih tanggal pada kalender untuk melihat detail deadline tugas.</p>
                        ) : selectedTaskCalendarTasks.length === 0 ? (
                          <p className="mt-2 text-sm text-slate-500">Tidak ada deadline tugas pada tanggal tersebut.</p>
                        ) : (
                          <div className="mt-3 grid gap-3 md:grid-cols-2">
                            {selectedTaskCalendarTasks.map((task) => (
                              <div key={task.id} className="rounded-xl border border-white bg-white/80 p-3 shadow-sm">
                                <div className="flex items-start justify-between gap-3"><p className="font-semibold text-slate-900">{task.title}</p><Badge className={task.status === "Selesai" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : task.status === "Tertunda" ? "border-slate-200 bg-slate-100 text-slate-600" : "border-amber-200 bg-amber-50 text-amber-700"}>{task.status}</Badge></div>
                                <p className="mt-2 text-xs text-slate-600">Prioritas: <span className="font-semibold">{task.priority}</span>{task.isRecurring === 1 ? " · Tugas rutin" : ""}</p>
                                {task.description && <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{task.description}</p>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Chat" && (() => {
            const messages = isLive ? (chatQuery.data ?? []) : [];
            return (
              <div className="space-y-6">
                <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                  <CardHeader><CardTitle className="text-base text-slate-900">Pusat Pesan & Forum Umum</CardTitle><p className="mt-1 text-xs text-slate-500">Chat pribadi antarstaff atau diskusi di forum umum gereja.</p></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-col gap-3 border-b border-slate-100 pb-3">
                      <div className="flex gap-2">
                        <Button type="button" variant={chatTab === "general" ? "default" : "outline"} size="sm" onClick={() => setChatTab("general")} className={chatTab === "general" ? "bg-amber-900 text-white" : "bg-amber-50 text-amber-900"}>Forum Umum PIC</Button>
                        <Button type="button" variant={chatTab === "private" ? "default" : "outline"} size="sm" onClick={() => setChatTab("private")} className={chatTab === "private" ? "bg-amber-900 text-white" : "text-slate-700"}>Chat Pribadi</Button>
                      </div>
                      {chatTab === "private" && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-700">Pilih Rekan:</span>
                          <select
                            value={selectedRecipientId}
                            onChange={(e) => setSelectedRecipientId(e.target.value)}
                            className="h-9 rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none"
                          >
                            <option value="">-- Pilih Rekan Kerja --</option>
                            {staffList.map((st) => (
                              <option key={st.id} value={st.id.toString()}>{st.personName} ({st.divisi})</option>
                            ))}
                          </select>
                        </div>
                      )}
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
                <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base text-slate-900">Detail Kehadiran Bulanan</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Riwayat absensi {displayName} pada {formatStaffCalendarMonth(attendanceMonth)}; hanya Senin–Jumat.</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-100 bg-amber-50/60 p-1 sm:justify-start">
                    <Button type="button" variant="outline" className="h-8 w-8 border-transparent bg-transparent p-0 text-slate-600 hover:bg-white" onClick={() => {
                      const [year, month] = attendanceMonth.split("-").map(Number);
                      setAttendanceMonth(getStaffCalendarMonthKey(new Date(year, month - 2, 1)));
                    }} aria-label="Periode absensi sebelumnya"><ChevronLeft className="h-4 w-4" /></Button>
                    <span className="min-w-36 text-center text-sm font-semibold capitalize text-slate-800">{formatStaffCalendarMonth(attendanceMonth)}</span>
                    <Button type="button" variant="outline" className="h-8 w-8 border-transparent bg-transparent p-0 text-slate-600 hover:bg-white" onClick={() => {
                      const [year, month] = attendanceMonth.split("-").map(Number);
                      setAttendanceMonth(getStaffCalendarMonthKey(new Date(year, month, 1)));
                    }} aria-label="Periode absensi berikutnya"><ChevronRight className="h-4 w-4" /></Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="space-y-2 border-b border-slate-100 p-5 text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">{attendanceView.available ? `${totalDays} hari kerja · ${presentDays} total hadir (termasuk terlambat) · ${onTimeDays} tepat waktu · ${lateDays} terlambat · ${attendanceView.attendanceMatched ? `${absentDays} tidak hadir` : "tidak hadir belum terverifikasi"} (${attentionDays} catatan perlu diperhatikan)` : "Dataset absensi belum tersedia"}</p>
                    <p>{attendanceView.available ? `Kehadiran ${attendanceRate}% · Disiplin hadir ${disciplineRate}%` : "Kehadiran dan disiplin hadir belum dapat dihitung."}</p>
                    <p className="leading-5">{ATTENDANCE_FORMULA_DESCRIPTION}</p>
                  </div>
                  {attendanceQuery.isLoading ? (
                    <div className="p-8 text-center text-sm text-slate-500">Memuat detail kehadiran...</div>
                  ) : attendanceQuery.isError ? (
                    <div className="p-8 text-center text-sm text-rose-700">Detail kehadiran belum dapat dimuat. Silakan coba lagi beberapa saat.</div>
                  ) : !isLive ? (
                    <div className="p-8 text-center text-sm text-slate-500">Masuk sebagai staff untuk melihat detail kehadiran.</div>
                  ) : rows.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">Belum ada data absensi pada periode {formatStaffCalendarMonth(attendanceMonth)}.</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[720px] text-left text-sm">
                        <thead className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                          <tr><th className="px-5 py-3 font-semibold">Tanggal</th><th className="px-5 py-3 font-semibold">Check In</th><th className="px-5 py-3 font-semibold">Check Out</th><th className="px-5 py-3 font-semibold">Status</th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {rows.map((row, idx) => (
                            <tr key={`${row.date}-${idx}`} className="hover:bg-amber-50/40">
                              <td className="px-5 py-4 font-medium text-slate-900">{row.date}</td>
                              <td className="px-5 py-4 text-slate-700 font-mono text-xs">{row.in}</td>
                              <td className="px-5 py-4 text-slate-700 font-mono text-xs">{row.out}</td>
                              <td className="px-5 py-4"><StatusBadge status={row.status} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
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

          {activeNav === "Pemesanan Ruangan" && (
            <div className="space-y-6">
              {canManageRoomBooking ? (
                <StaffRoomManagerDashboard />
              ) : (
                <Card className="border-amber-100 bg-white/85 shadow-sm"><CardContent className="p-8 text-center"><ShieldCheck className="mx-auto h-10 w-10 text-slate-300" /><h2 className="mt-4 text-base font-semibold text-slate-900">Akses Pemesanan Ruangan belum diberikan</h2><p className="mt-2 text-sm text-slate-500">Admin belum memberikan hak Pemesanan Ruangan untuk akun {displayName}.</p></CardContent></Card>
              )}
            </div>
          )}

          {activeNav === "Inventaris" && (canManageInventory ? (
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
          ) : (
            <Card className="border-amber-100 bg-white/85 shadow-sm"><CardContent className="p-8 text-center"><ShieldCheck className="mx-auto h-10 w-10 text-slate-300" /><h2 className="mt-4 text-base font-semibold text-slate-900">Akses Inventaris belum diberikan</h2><p className="mt-2 text-sm text-slate-500">Admin belum memberikan hak pencatatan Inventaris untuk akun {displayName}.</p></CardContent></Card>
          ))}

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
                  <Button type="button" onClick={() => { setItemError(""); if (!itemName.trim() || !room.trim() || !quantity || !price.trim()) { setItemError("Nama barang, ruangan, kuantitas, dan estimasi harga wajib diisi."); return; } requestItemMutation.mutate({ itemName: itemName.trim(), description: itemDesc.trim() || undefined, branch, room: room.trim(), quantity: Number(quantity), price: price.trim() }); }} disabled={requestItemMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{requestItemMutation.isPending ? "Mengirim..." : "Kirim Pengajuan Barang"}</Button>
                  {itemError && <p className="text-sm text-rose-600">{itemError}</p>}
                  {itemSubmitted && <p className="text-sm text-emerald-700">Pengajuan barang berhasil dikirim. Status dapat dilihat pada menu Status Pengajuan Barang.</p>}
                </CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Status Pengajuan Barang" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader><CardTitle className="text-base text-slate-900">Status Pengajuan Barang Saya</CardTitle><p className="mt-1 text-xs text-slate-500">Daftar ini hanya memuat pengajuan yang dibuat oleh akun {displayName}.</p></CardHeader>
                <CardContent className="p-0">
                  {itemRequests.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">Belum ada pengajuan barang dari akun Anda.</div>
                  ) : (
                    <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold">Tanggal</th><th className="px-5 py-3 font-semibold">Barang</th><th className="px-5 py-3 font-semibold">Cabang / Ruangan</th><th className="px-5 py-3 font-semibold">Qty</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Catatan Admin</th></tr></thead><tbody className="divide-y divide-slate-100">{itemRequests.map((request: any) => { const status = request.status === "approved" ? "Disetujui" : request.status === "rejected" ? "Ditolak" : "Menunggu"; const statusClass = request.status === "approved" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : request.status === "rejected" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-amber-200 bg-amber-50 text-amber-700"; return <tr key={request.id}><td className="px-5 py-4 text-slate-600">{request.createdAt ? new Date(request.createdAt).toLocaleDateString("id-ID") : "-"}</td><td className="px-5 py-4 font-medium text-slate-900">{request.itemName}</td><td className="px-5 py-4 text-slate-600">{request.branch} / {request.room}</td><td className="px-5 py-4 text-slate-600">{request.quantity}</td><td className="px-5 py-4"><Badge className={statusClass}>{status}</Badge></td><td className="px-5 py-4 text-slate-600">{request.adminNote || "-"}</td></tr>; })}</tbody></table></div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeNav === "Riwayat" && (
            <div className="space-y-6">
              <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader><CardTitle className="text-base text-slate-900">Riwayat Aktivitas & Kehadiran</CardTitle><p className="mt-1 text-xs text-slate-500">Catatan kehadiran Senin–Jumat pada {formatStaffCalendarMonth(attendanceMonth)}.</p></CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                        <tr><th className="px-5 py-3 font-semibold">Tanggal</th><th className="px-5 py-3 font-semibold">Durasi</th><th className="px-5 py-3 font-semibold">Status</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {rows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-amber-50/40">
                            <td className="px-5 py-4 font-medium text-slate-900">{row.date}</td>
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
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Selamat Pagi {displayName.split(" ")[0]}.</h2>
                  <p className="mt-1.5 text-sm text-slate-600">Semoga hari mu menyenangkan. Terus layani Tuhan.</p>
                </div>
                <Button type="button" className="bg-[#17233d] text-white hover:bg-[#223252]" onClick={() => setShowLeaveForm(true)}><FileText className="mr-2 h-4 w-4" />Ajukan cuti</Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="border-violet-100 bg-gradient-to-br from-violet-50 to-white shadow-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-violet-700">Poin KPI terkumpul</span><span className="rounded-xl bg-violet-100 p-2 text-violet-700"><Award className="h-4 w-4" /></span></div><p className="text-3xl font-semibold text-slate-950">{formatKpiScore(earnedKpiPoints, 1)}</p><p className="mt-1 text-xs text-violet-700">Dari {kpiScoredTasks.length} tugas yang dinilai</p></CardContent></Card>
                <Card className="border-amber-100 bg-gradient-to-br from-amber-50 to-white shadow-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-amber-800">Rata-rata KPI</span><span className="rounded-xl bg-amber-100 p-2 text-amber-700"><BarChart3 className="h-4 w-4" /></span></div><p className="text-3xl font-semibold text-slate-950">{kpiAverage ? `${formatKpiScore(kpiAverage)}/5` : "-"}</p><p className="mt-1 text-xs text-amber-700">Ketepatan, kualitas, dan review atasan</p></CardContent></Card>
                <Card className="border-blue-100 bg-gradient-to-br from-blue-50 to-white shadow-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-blue-800">Kehadiran periode</span><span className="rounded-xl bg-blue-100 p-2 text-blue-700"><CalendarCheck className="h-4 w-4" /></span></div><p className="text-3xl font-semibold text-slate-950">{attendanceView.available ? presentDays : "—"}<span className="text-base font-normal text-slate-500">/{attendanceView.available ? totalDays : "—"} hari kerja</span></p><p className="mt-1 text-xs text-blue-700">{formatStaffCalendarMonth(attendanceMonth)}</p><p className="mt-1 text-xs text-blue-700">{attendanceView.available ? `Kehadiran ${attendanceRate}% · Disiplin hadir ${disciplineRate}%` : "Dataset absensi belum tersedia"}</p><p className="mt-1 text-xs text-blue-700">{attendanceView.available ? `${onTimeDays} tepat waktu · ${lateDays} terlambat · ${attendanceView.attendanceMatched ? `${absentDays} tidak hadir` : "tidak hadir belum terverifikasi"} (${attentionDays} perlu diperhatikan)` : ""}</p></CardContent></Card>
                <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50 to-white shadow-sm"><CardContent className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm text-emerald-800">Pengajuan & cuti</span><span className="rounded-xl bg-emerald-100 p-2 text-emerald-700"><FileText className="h-4 w-4" /></span></div><p className="text-3xl font-semibold text-slate-950">{pendingLeaveCount}</p><p className="mt-1 text-xs text-emerald-700">Menunggu · {approvedLeaveCount} disetujui · saldo {leaveBalance} hari</p></CardContent></Card>
              </div>

              <p className="mt-3 text-xs leading-5 text-slate-500">{ATTENDANCE_FORMULA_DESCRIPTION}</p>

              <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                  <CardHeader className="border-b border-slate-100 pb-4"><CardTitle className="text-base text-slate-900">Rincian Nilai KPI</CardTitle><p className="mt-1 text-xs text-slate-500">Ringkasan nilai dari tugas yang telah direview. Tugas tertunda tidak dihitung.</p></CardHeader>
                  <CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold">Indikator</th><th className="px-5 py-3 font-semibold">Sumber</th><th className="px-5 py-3 text-right font-semibold">Nilai</th></tr></thead><tbody className="divide-y divide-slate-100"><tr><td className="px-5 py-3 font-medium text-slate-800">Ketepatan waktu</td><td className="px-5 py-3 text-xs text-blue-700">Otomatis dari deadline</td><td className="px-5 py-3 text-right font-semibold text-slate-900">{timelinessAverage ? `${formatKpiScore(timelinessAverage)}/5` : "-"}</td></tr><tr><td className="px-5 py-3 font-medium text-slate-800">Kualitas hasil kerja</td><td className="px-5 py-3 text-xs text-blue-700">Otomatis dari jumlah revisi</td><td className="px-5 py-3 text-right font-semibold text-slate-900">{qualityAverage ? `${formatKpiScore(qualityAverage)}/5` : "-"}</td></tr><tr><td className="px-5 py-3 font-medium text-slate-800">Responsivitas</td><td className="px-5 py-3 text-xs text-violet-700">Otomatis dari waktu mulai</td><td className="px-5 py-3 text-right font-semibold text-slate-900">{responsivenessAverage ? `${formatKpiScore(responsivenessAverage)}/5` : "-"}</td></tr><tr><td className="px-5 py-3 font-medium text-slate-800">Dokumentasi</td><td className="px-5 py-3 text-xs text-emerald-700">Otomatis dari notes & foto</td><td className="px-5 py-3 text-right font-semibold text-slate-900">{documentationAverage ? `${formatKpiScore(documentationAverage)}/5` : "-"}</td></tr><tr><td className="px-5 py-3 font-medium text-slate-800">Komunikasi & kreativitas</td><td className="px-5 py-3 text-xs text-amber-700">Review atasan</td><td className="px-5 py-3 text-right font-semibold text-slate-900">{kpiScoredTasks.length ? `${formatKpiScore(kpiScoredTasks.reduce((sum, task) => sum + Number(task.kpiCommunicationScore ?? 0) + Number(task.kpiCreativityScore ?? 0), 0) / (kpiScoredTasks.length * 2))}/5` : "-"}</td></tr></tbody></table></div></CardContent>
                </Card>
                <Card className="border-emerald-100 bg-white/85 shadow-sm backdrop-blur-sm"><CardHeader className="border-b border-slate-100 pb-4"><CardTitle className="text-base text-slate-900">Status Pengajuan</CardTitle><p className="mt-1 text-xs text-slate-500">Cuti dan kebutuhan barang dari akun Anda.</p></CardHeader><CardContent className="space-y-3 p-5"><div className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3"><span className="text-sm text-slate-700">Cuti menunggu</span><strong className="text-amber-800">{pendingLeaveCount}</strong></div><div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3"><span className="text-sm text-slate-700">Cuti disetujui</span><strong className="text-emerald-800">{approvedLeaveCount}</strong></div><div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3"><span className="text-sm text-slate-700">Pengajuan barang</span><strong className="text-slate-800">{itemRequests.length}</strong></div></CardContent></Card>
              </div>

              <Card className="mt-6 border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base text-slate-900"><ClipboardList className="h-4 w-4 text-amber-700" /> Riwayat Pekerjaan Selesai</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Tugas yang sudah diselesaikan dan difinalisasi pada periode yang dipilih, beserta nilai dan catatan review atasan.</p>
                  </div>
                  <div className="grid w-full grid-cols-2 gap-2 lg:w-auto">
                    <div className="space-y-1"><Label htmlFor="staff-history-start" className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Dari tanggal</Label><Input id="staff-history-start" type="date" value={historyStartDate} onChange={(event) => setHistoryStartDate(event.target.value)} className="h-9 border-slate-200 text-xs lg:w-36" /></div>
                    <div className="space-y-1"><Label htmlFor="staff-history-end" className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Sampai tanggal</Label><Input id="staff-history-end" type="date" value={historyEndDate} onChange={(event) => setHistoryEndDate(event.target.value)} className="h-9 border-slate-200 text-xs lg:w-36" /></div>
                  </div>
                </CardHeader>
                <CardContent className="p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-amber-800">Periode: {historyPeriodLabel}</p>
                    <Badge className="border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50">{completedTaskHistory.length} tugas selesai</Badge>
                  </div>
                  {!historyPeriodValid ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Tanggal mulai harus sama dengan atau lebih awal dari tanggal akhir.</div>
                  ) : completedTaskHistory.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">Belum ada tugas selesai pada periode ini.</div>
                  ) : (
                    <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3 font-semibold">Pekerjaan</th><th className="px-4 py-3 font-semibold">Deadline</th><th className="px-4 py-3 font-semibold">Selesai</th><th className="px-4 py-3 text-center font-semibold">Nilai</th><th className="px-4 py-3 font-semibold">Catatan Review</th></tr></thead><tbody className="divide-y divide-slate-100">{completedTaskHistory.map((task) => <tr key={task.id} className="align-top"><td className="px-4 py-3"><p className="font-semibold text-slate-800">{task.title}</p><p className="mt-1 text-xs text-slate-500">{task.status}</p></td><td className="px-4 py-3 text-xs text-slate-600">{task.dueDate || "-"}</td><td className="px-4 py-3 text-xs text-slate-600">{task.completedAt ? new Date(task.completedAt).toLocaleDateString("id-ID") : task.finishedAt ? new Date(task.finishedAt).toLocaleDateString("id-ID") : "-"}</td><td className="px-4 py-3 text-center font-semibold text-slate-800">{task.kpiScore || "Belum dinilai"}</td><td className="max-w-sm whitespace-pre-wrap px-4 py-3 text-xs leading-relaxed text-slate-600">{task.adminReviewNotes || "Tidak ada catatan review."}</td></tr>)}</tbody></table></div>
                  )}
                </CardContent>
              </Card>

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
                  <CardContent className="p-5 space-y-3">
                    {staffAnnouncementsQuery.isLoading ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">Memuat pengumuman...</div>
                    ) : (!staffAnnouncementsQuery.data || staffAnnouncementsQuery.data.length === 0) ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">Belum ada pengumuman atau jadwal.</div>
                    ) : (
                      staffAnnouncementsQuery.data.map((ann: any) => (
                        <div key={ann.id} className="rounded-xl border border-amber-100 bg-amber-50/40 p-4 shadow-sm space-y-1">
                          <div className="flex items-center justify-between">
                            <Badge className="border-amber-200 bg-amber-100 text-amber-900 text-[10px]">{ann.category}</Badge>
                            <span className="text-[10px] text-slate-400">{new Date(ann.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900">{ann.title}</h4>
                          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">{ann.content}</p>
                          <p className="text-[10px] text-slate-400">Oleh: {ann.createdBy}</p>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>

              <Card className="mt-6 border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
                <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base text-slate-900"><Building2 className="h-4 w-4 text-amber-700" /> Kalender Penggunaan Ruangan</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">Kegiatan dan ruangan yang sudah disetujui untuk seluruh karyawan.</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-100 bg-amber-50/60 p-1 sm:justify-start">
                    <Button type="button" variant="outline" className="h-8 w-8 border-transparent bg-transparent p-0 text-slate-600 hover:bg-white" onClick={() => {
                      const [year, month] = calendarMonth.split("-").map(Number);
                      const next = new Date(year, month - 2, 1);
                      setCalendarMonth(getStaffCalendarMonthKey(next));
                    }} aria-label="Bulan sebelumnya"><ChevronLeft className="h-4 w-4" /></Button>
                    <span className="min-w-36 text-center text-sm font-semibold capitalize text-slate-800">{formatStaffCalendarMonth(calendarMonth)}</span>
                    <Button type="button" variant="outline" className="h-8 w-8 border-transparent bg-transparent p-0 text-slate-600 hover:bg-white" onClick={() => {
                      const [year, month] = calendarMonth.split("-").map(Number);
                      const next = new Date(year, month, 1);
                      setCalendarMonth(getStaffCalendarMonthKey(next));
                    }} aria-label="Bulan berikutnya"><ChevronRight className="h-4 w-4" /></Button>
                  </div>
                </CardHeader>
                <CardContent className="p-4 sm:p-5">
                  {roomCalendarQuery.isLoading ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">Memuat jadwal ruangan...</div>
                  ) : roomCalendarQuery.isError ? (
                    <div className="rounded-xl border border-dashed border-rose-200 bg-rose-50/50 p-8 text-center text-sm text-rose-700">Kalender ruangan belum dapat dimuat. Silakan coba lagi beberapa saat.</div>
                  ) : (
                    <>
                      <div className="grid grid-cols-7 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                        {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((dayName) => <div key={dayName} className="bg-slate-50 px-1 py-2 text-center text-[10px] font-bold uppercase tracking-wide text-slate-500 sm:px-2">{dayName}</div>)}
                        {calendarCells.map((cell, index) => {
                          if (!cell) return <div key={`empty-${index}`} className="min-h-20 border-t border-slate-200 bg-slate-50/70 sm:min-h-24" />;
                          const dayBookings = roomCalendarByDate.get(cell.key) ?? [];
                          const isSelected = selectedCalendarDate === cell.key;
                          return (
                            <button key={cell.key} type="button" onClick={() => setSelectedCalendarDate(cell.key)} className={`min-h-20 border-t border-slate-200 bg-white p-1.5 text-left align-top transition hover:bg-amber-50 sm:min-h-24 sm:p-2 ${isSelected ? "relative z-10 bg-amber-50 ring-2 ring-inset ring-amber-500" : ""}`} aria-label={`Lihat jadwal ${cell.key}`}>
                              <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold ${dayBookings.length > 0 ? "bg-amber-100 text-amber-900" : "text-slate-500"}`}>{cell.day}</span>
                              <div className="mt-1 space-y-1">
                                {dayBookings.slice(0, 2).map((booking) => (
                                  <div key={booking.id} className="truncate rounded-md bg-[#17233d]/5 px-1.5 py-1 text-[10px] font-medium leading-tight text-slate-700" title={getRoomBookingEventLabel(booking.eventTitle, booking.eventPurpose)}>
                                    <span className="block truncate text-amber-800">{getRoomBookingEventLabel(booking.eventTitle, booking.eventPurpose)}</span>
                                    <span className="block truncate text-slate-500">{booking.rooms.map((room) => room.roomName).join(", ") || "Ruangan"}</span>
                                  </div>
                                ))}
                                {dayBookings.length > 2 && <span className="block px-1 text-[10px] font-semibold text-amber-700">+{dayBookings.length - 2} kegiatan</span>}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Detail tanggal</p>
                        {!selectedCalendarDate ? (
                          <p className="mt-2 text-sm text-slate-500">Pilih tanggal pada kalender untuk melihat kegiatan dan ruangan yang digunakan.</p>
                        ) : selectedCalendarBookings.length === 0 ? (
                          <p className="mt-2 text-sm text-slate-500">Tidak ada kegiatan ruangan yang disetujui pada tanggal tersebut.</p>
                        ) : (
                          <div className="mt-3 grid gap-3 md:grid-cols-2">
                            {selectedCalendarBookings.map((booking) => (
                              <div key={booking.id} className="rounded-xl border border-white bg-white/80 p-3 shadow-sm">
                                <p className="font-semibold text-slate-900">{getRoomBookingEventLabel(booking.eventTitle, booking.eventPurpose)}</p>
                                {getRoomBookingDetails(booking.eventDetails, booking.eventPurpose, booking.eventTitle) && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{getRoomBookingDetails(booking.eventDetails, booking.eventPurpose, booking.eventTitle)}</p>}
                                <p className="mt-1 flex items-start gap-2 text-xs text-slate-600"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />{booking.rooms.map((room) => room.roomName).join(", ") || "Ruangan belum tercatat"}</p>
                                <p className="mt-1 flex items-center gap-2 text-xs text-slate-500"><Clock className="h-3.5 w-3.5 text-amber-700" />{booking.startTime}–{booking.endTime}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </>
          )}
          <footer className="border-t border-amber-100 py-5 text-xs text-slate-400">{isLive ? "Data absensi dan cuti dimuat dari akun Anda." : "Masuk untuk memuat data absensi dan cuti dari akun Anda."}</footer>
        </main>
      </div>

      {showLeaveForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl border border-amber-200 bg-[#fffdf8] p-6 shadow-2xl sm:rounded-3xl sm:p-8">
            <div className="flex items-start justify-between gap-4"><div><p className="text-sm font-medium text-amber-700">Pengajuan baru</p><h2 className="mt-1 text-2xl font-semibold text-slate-950">Ajukan cuti</h2></div><button type="button" onClick={() => setShowLeaveForm(false)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button></div>
            {leaveSubmitted ? (
              <div className="py-10 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" /><h3 className="mt-4 text-lg font-semibold text-slate-900">Pengajuan berhasil dikirim</h3><p className="mt-2 text-sm text-slate-500">Admin akan memeriksa pengajuan Anda. Statusnya dapat dipantau di portal.</p><Button type="button" onClick={() => { setLeaveSubmitted(false); setShowLeaveForm(false); }} className="mt-6 bg-[#17233d] text-white hover:bg-[#223252]">Kembali ke portal</Button></div>
            ) : (
              <div className="mt-7 space-y-5"><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="leave-start">Mulai</Label><div className="relative"><CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input id="leave-start" type="date" value={leaveStart} onChange={(event) => setLeaveStart(event.target.value)} className="h-11 border-slate-200 pl-10" /></div></div><div className="space-y-2"><Label htmlFor="leave-end">Selesai</Label><div className="relative"><CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input id="leave-end" type="date" value={leaveEnd} onChange={(event) => setLeaveEnd(event.target.value)} className="h-11 border-slate-200 pl-10" /></div></div></div><div className="space-y-2"><Label htmlFor="leave-reason">Keperluan</Label><textarea id="leave-reason" value={leaveReason} onChange={(event) => setLeaveReason(event.target.value)} className="min-h-28 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100" /></div><div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3 text-xs leading-5 text-slate-600"><span className="font-semibold text-slate-800">Ringkasan:</span> {leaveDayCount} hari cuti akan diajukan. Saldo setelah disetujui menjadi {Math.max(0, leaveBalance - leaveDayCount)} hari.</div>{leaveError && <p className="text-sm text-rose-600">{leaveError}</p>}<Button type="button" disabled={requestLeaveMutation.isPending} onClick={submitLeave} className="h-11 w-full bg-[#17233d] text-white hover:bg-[#223252]">{requestLeaveMutation.isPending ? "Mengirim..." : "Kirim pengajuan"} <ArrowRight className="ml-2 h-4 w-4" /></Button></div>
            )}
          </div>
        </div>
      )}

      {/* Floating Chat Button at Bottom-Right */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
        {floatingChatOpen && (
          <div className="mb-3 flex h-[480px] w-[360px] flex-col rounded-2xl border border-amber-200 bg-white shadow-2xl sm:w-[400px]">
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#17233d] px-4 py-3 text-white rounded-t-2xl">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-white font-bold text-xs">💬</div>
                <div>
                  <h4 className="text-sm font-semibold">Pusat Pesan Gereja</h4>
                  <p className="text-[10px] text-slate-300">Forum Umum & Chat Pribadi</p>
                </div>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => setFloatingChatOpen(false)} className="h-8 w-8 p-0 text-white hover:bg-white/10">✕</Button>
            </div>
            
            <div className="flex border-b border-slate-100 bg-slate-50 p-2">
              <button type="button" onClick={() => setChatTab("general")} className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition ${chatTab === "general" ? "bg-amber-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-200/60"}`}>Forum Umum</button>
              <button type="button" onClick={() => setChatTab("private")} className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition ${chatTab === "private" ? "bg-amber-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-200/60"}`}>Chat Pribadi</button>
            </div>

            {chatTab === "private" && (
              <div className="border-b border-slate-100 bg-amber-50/50 px-3 py-2 flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-700">Kepada:</span>
                <select
                  value={selectedRecipientId}
                  onChange={(e) => setSelectedRecipientId(e.target.value)}
                  className="h-8 flex-1 rounded border border-slate-200 bg-white px-2 text-xs text-slate-800 outline-none"
                >
                  <option value="">-- Pilih Rekan Staff --</option>
                  {staffList.map((st: any) => (
                    <option key={st.id} value={st.userId}>
                      {st.personName} ({st.divisi})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50/30">
              {(() => {
                const rawMsgs = isLive ? (chatQuery.data ?? []) : [];
                const filtered = rawMsgs.filter((m: any) => {
                  if (chatTab === "general") return Number(m.isGeneral) === 1;
                  return Number(m.isGeneral) === 0 && (String(m.receiverId) === String(selectedRecipientId) || String(m.senderId) === String(selectedRecipientId));
                });
                if (filtered.length === 0) {
                  return (
                    <div className="flex h-full flex-col items-center justify-center text-center text-slate-400 p-4">
                      <p className="text-xs">Belum ada pesan di ruang ini.</p>
                      <p className="text-[10px] mt-1">Kirim pesan pertama Anda di bawah.</p>
                    </div>
                  );
                }
                return filtered.map((m: any) => (
                  <div key={m.id} className="flex flex-col rounded-xl bg-white p-2.5 shadow-xs border border-slate-100">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-amber-900">
                      <span>{m.senderName ?? "Staff"}</span>
                      <span className="text-[10px] font-normal text-slate-400">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-700 leading-relaxed">{m.message}</p>
                  </div>
                ));
              })()}
            </div>

            <div className="border-t border-slate-100 bg-white p-3 rounded-b-2xl">
              <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2">
                <input
                  type="text"
                  placeholder={chatTab === "private" && !selectedRecipientId ? "Pilih rekan staff dulu..." : "Tulis pesan..."}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  disabled={chatTab === "private" && !selectedRecipientId}
                  className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 outline-none focus:border-amber-400 focus:bg-white"
                />
                <Button type="submit" disabled={chatTab === "private" && !selectedRecipientId} className="h-10 bg-[#17233d] px-4 text-xs text-white hover:bg-[#223252]">Kirim</Button>
              </form>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setFloatingChatOpen(!floatingChatOpen)}
          className="group flex h-14 w-14 items-center justify-center rounded-full bg-[#17233d] text-white shadow-2xl transition hover:bg-[#223252] hover:scale-105 active:scale-95"
          title="Buka Chat Gereja"
        >
          <MessageSquare className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}

export default function StaffPortalMockup() {
  const [location] = useLocation();
  const { user, loading: authLoading } = useAuth();
  const staffRouteActive = isStaffPortalRoute(location);
  let codeVerified = false;
  try {
    codeVerified = sessionStorage.getItem(STAFF_ACCESS_SESSION_KEY) === "1";
  } catch {
    codeVerified = false;
  }
  const isStaffSession = isStaffSessionUser(user);

  useEffect(() => {
    if (!staffRouteActive || authLoading || isStaffSession) return;
    try {
      sessionStorage.removeItem(STAFF_ACCESS_SESSION_KEY);
    } catch {
      // Ignore storage errors; the login form remains the safe fallback.
    }
  }, [authLoading, isStaffSession, staffRouteActive]);

  if (staffRouteActive && codeVerified && authLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-sm text-white">Memeriksa sesi Portal Staff...</div>;
  }

  return staffRouteActive && codeVerified && isStaffSession ? <StaffPortalDashboard /> : <LoginMockup />;
}

function StaffRoomManagerDashboard() {
  const utils = trpc.useUtils();
  const bookingsQuery = trpc.roomBooking.staffListBookings.useQuery(undefined, { refetchOnWindowFocus: true });
  const catalogQuery = trpc.roomBooking.listCatalogs.useQuery();
  const bookings = (bookingsQuery.data ?? []) as any[];
  const catalogs = (catalogQuery.data ?? []) as any[];

  const [statusFilter, setStatusFilter] = useState<string>("Semua");
  const [bookingQueueFilter, setBookingQueueFilter] = useState<RoomBookingQueue>("Perlu tindakan");
  const [bookingRoomFilter, setBookingRoomFilter] = useState("");
  const [bookingDateFilter, setBookingDateFilter] = useState("");
  const [bookingSort, setBookingSort] = useState<RoomBookingSort>("Terbaru masuk");
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  
  // State edit details
  const [editDate, setEditDate] = useState("");
  const [editStartTime, setEditStartTime] = useState("");
  const [editEndTime, setEditEndTime] = useState("");
  const [editStatus, setEditStatus] = useState<any>("Disetujui");
  const [editRoomIds, setEditRoomIds] = useState<number[]>([]);
  const [actionNotes, setActionNotes] = useState("");

  // Calendar month state
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);

  const updateDetailsMutation = trpc.roomBooking.staffUpdateBookingDetails.useMutation({
    onSuccess: () => {
      alert("Pemesanan ruangan berhasil diperbarui");
      setSelectedBooking(null);
      void utils.roomBooking.staffListBookings.invalidate();
    },
    onError: (err: any) => {
      alert(err.message || "Gagal memperbarui pemesanan");
    },
  });

  const updateStatusMutation = trpc.roomBooking.staffUpdateBookingStatus.useMutation({
    onSuccess: () => {
      alert("Status pemesanan berhasil diperbarui");
      setSelectedBooking(null);
      void utils.roomBooking.staffListBookings.invalidate();
    },
    onError: (err: any) => {
      alert(err.message || "Gagal memperbarui status booking");
    },
  });

  const bookingCounts = getRoomBookingQueueCounts(bookings);
  const filteredBookings = filterAndSortRoomBookings(bookings, {
    queue: bookingQueueFilter,
    status: statusFilter === "Semua" ? "Semua status" : statusFilter,
    roomId: bookingRoomFilter,
    eventDate: bookingDateFilter,
    sort: bookingSort,
  });

  // Helper calendar computation
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

  const calendarDays = [];
  for (let i = 0; i < firstDayIndex; i++) {
    calendarDays.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    const dateStr = `${year}-${mm}-${dd}`;
    calendarDays.push({ day: d, dateStr });
  }

  const openEditModal = (b: any) => {
    setSelectedBooking(b);
    setEditDate(b.eventDate);
    setEditStartTime(b.startTime);
    setEditEndTime(b.endTime);
    setEditStatus(b.status);
    setEditRoomIds(b.rooms?.map((r: any) => r.roomId) || []);
    setActionNotes(b.adminNotes || "");
  };

  const toggleRoomId = (id: number) => {
    if (editRoomIds.includes(id)) {
      setEditRoomIds(editRoomIds.filter(i => i !== id));
    } else {
      setEditRoomIds([...editRoomIds, id]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Kalender Bulanan Penggunaan Ruangan */}
      <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-base text-slate-900"><Calendar className="h-5 w-5 text-amber-700" />Kalender Penggunaan Ruangan ({monthNames[month]} {year})</CardTitle>
            <p className="mt-1 text-xs text-slate-500">Klik tanggal untuk melihat kegiatan dan ruangan yang terpakai.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCalendarDate(new Date(year, month - 1, 1))} className="border-amber-200 bg-white text-slate-700 text-xs">Bulan Lalu</Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setCalendarDate(new Date())} className="border-amber-200 bg-white text-slate-700 text-xs">Hari Ini</Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setCalendarDate(new Date(year, month + 1, 1))} className="border-amber-200 bg-white text-slate-700 text-xs">Bulan Depan</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate-600 pb-2">
            <div>Min</div><div>Sen</div><div>Sel</div><div>Rab</div><div>Kam</div><div>Jum</div><div>Sab</div>
          </div>
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((item, idx) => {
                  if (!item) return <div key={`empty-${idx}`} className="h-24 rounded-xl bg-slate-50/40 p-1"></div>;
                  const dayBookings = bookings.filter((b) => b.eventDate === item.dateStr && b.status === "Disetujui");
                  return (
                    <div key={item.dateStr} onClick={() => setSelectedCalendarDate(item.dateStr)} className="h-24 overflow-y-auto rounded-xl border border-amber-100/60 bg-white p-1.5 shadow-2xs hover:border-amber-400 cursor-pointer transition hover:bg-amber-50/30">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-slate-800">{item.day}</span>
                        {dayBookings.length > 0 && (
                          <span className="rounded-full bg-amber-700 text-white text-[9px] px-1.5 py-0.2 font-bold">{dayBookings.length}</span>
                        )}
                      </div>
                      <div className="space-y-1">
                        {dayBookings.slice(0, 2).map((b) => (
                          <div key={b.id} onClick={(e) => { e.stopPropagation(); openEditModal(b); }} className="cursor-pointer rounded bg-amber-50 px-1 py-0.5 text-[10px] font-medium text-amber-900 border border-amber-200 truncate hover:bg-amber-100" title={`${b.eventPurpose} (${b.startTime}-${b.endTime})`}>
                            {b.startTime} {b.eventPurpose}
                          </div>
                        ))}
                        {dayBookings.length > 2 && (
                          <div className="text-[9px] text-amber-800 font-bold text-center">+{dayBookings.length - 2} lagi (Klik)</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
        </CardContent>
      </Card>

      {/* Daftar Booking Masuk */}
      <Card className="border-amber-100 bg-white/85 shadow-sm backdrop-blur-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-base text-slate-900"><Building className="h-5 w-5 text-amber-700" />Pengelolaan Pemesanan Ruangan</CardTitle>
            <p className="mt-1 text-xs text-slate-500">Tinjau, setujui, ubah jadwal, atau batalkan pemesanan ruangan.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={() => window.location.assign("/rooms/book")} className="bg-[#17233d] text-white hover:bg-[#223252] text-xs h-10">Buat Booking Baru</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-5">
            <RoomAvailabilitySearch rooms={catalogs} bookings={bookings} />
          </div>
          <div className="mb-5 rounded-2xl border border-amber-100 bg-amber-50/40 p-4">
            <div className="mb-4 grid gap-2 sm:grid-cols-3">
              {([['Perlu tindakan', bookingCounts.pending, 'Pengajuan yang menunggu keputusan'], ['Sudah ditindak', bookingCounts.processed, 'Disetujui, ditolak, atau dibatalkan'], ['Semua', bookingCounts.total, 'Seluruh riwayat booking']] as const).map(([value, count, description]) => (
                <button key={value} type="button" onClick={() => { setBookingQueueFilter(value); setStatusFilter("Semua"); }} className={`rounded-xl border p-3 text-left transition ${bookingQueueFilter === value ? "border-amber-400 bg-white shadow-sm" : "border-slate-200 bg-white/70 hover:border-amber-200"}`}>
                  <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-700">{value}</span><span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{count}</span></div>
                  <p className="mt-1 text-[11px] leading-4 text-slate-500">{description}</p>
                </button>
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Status</label><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-amber-400"><option value="Semua">Semua status</option><option value="Pending">Pending</option><option value="Disetujui">Disetujui</option><option value="Ditolak">Ditolak</option><option value="Batal">Batal</option></select></div>
              <div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Ruangan</label><select value={bookingRoomFilter} onChange={(event) => setBookingRoomFilter(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-amber-400"><option value="">Semua ruangan</option>{catalogs.map((room: any) => <option key={room.id} value={String(room.id)}>{room.roomName} ({room.branch})</option>)}</select></div>
              <div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Tanggal kegiatan</label><input type="date" value={bookingDateFilter} onChange={(event) => setBookingDateFilter(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-amber-400" /></div>
              <div><label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Urutkan</label><select value={bookingSort} onChange={(event) => setBookingSort(event.target.value as RoomBookingSort)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-amber-400"><option>Terbaru masuk</option><option>Tanggal terdekat</option><option>Tanggal terjauh</option></select></div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"><span>Menampilkan {filteredBookings.length} dari {bookingCounts.total} pemesanan.</span>{(statusFilter !== "Semua" || bookingRoomFilter || bookingDateFilter || bookingQueueFilter !== "Perlu tindakan") && <button type="button" onClick={() => { setBookingQueueFilter("Perlu tindakan"); setStatusFilter("Semua"); setBookingRoomFilter(""); setBookingDateFilter(""); setBookingSort("Terbaru masuk"); }} className="font-semibold text-amber-800 hover:text-amber-950">Reset filter</button>}</div>
          </div>
          {bookingsQuery.isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">Memuat data pemesanan ruangan...</div>
          ) : bookingsQuery.isError ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-red-600 font-medium">Gagal memuat data: {bookingsQuery.error?.message || "Terjadi kesalahan server"}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void bookingsQuery.refetch()} className="border-amber-200 bg-white text-slate-700">Muat Ulang</Button>
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm text-slate-500">Tidak ada pemesanan yang sesuai dengan filter saat ini.</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void bookingsQuery.refetch()} className="border-amber-200 bg-white text-slate-700 text-xs">Cari / Refresh Data</Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-amber-200/60 bg-amber-50/50 text-xs font-bold uppercase text-slate-700">
                  <tr>
                    <th className="px-4 py-3">Kode / Pemohon</th>
                    <th className="px-4 py-3">Kegiatan & Ruangan</th>
                    <th className="px-4 py-3">Waktu & Tanggal</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-amber-50/20">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{b.bookingCode}</div>
                        <div className="text-xs text-slate-600">{b.applicantName} ({b.applicantPhone})</div>
                        {b.telegramId && <div className="text-[11px] text-amber-800">Telegram: @{b.telegramId}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{b.eventPurpose}</div>
                        <div className="text-xs text-slate-500">
                          {b.rooms?.map((r: any) => `${r.roomName} (${r.branch})`).join(", ") || "-"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div className="font-medium text-slate-800">{b.eventDate}</div>
                        <div>{b.startTime} - {b.endTime}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          b.status === "Disetujui" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                          b.status === "Ditolak" ? "bg-red-50 text-red-700 border border-red-200" :
                          b.status === "Batal" ? "bg-slate-100 text-slate-600 border border-slate-200" :
                          "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {b.status === "Pending" && (
                            <>
                              <Button type="button" size="sm" onClick={() => updateStatusMutation.mutate({ bookingId: b.id, status: "Disetujui", adminNotes: "" })} className="bg-emerald-600 text-white hover:bg-emerald-700 text-xs h-8 px-2.5">
                                Setujui
                              </Button>
                              <Button type="button" size="sm" onClick={() => updateStatusMutation.mutate({ bookingId: b.id, status: "Ditolak", adminNotes: "" })} className="bg-rose-600 text-white hover:bg-rose-700 text-xs h-8 px-2.5">
                                Tolak
                              </Button>
                            </>
                          )}
                          <Button type="button" variant="outline" size="sm" onClick={() => openEditModal(b)} className="border-amber-200 bg-white text-slate-700 hover:bg-amber-50 text-xs h-8">
                            Kelola / Ubah
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Kelola & Edit Lengkap */}
      {/* Modal Daftar Booking pada Tanggal yang Diklik */}
      {selectedCalendarDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Daftar Pemesanan Tanggal: {selectedCalendarDate}</h3>
                <p className="text-xs text-slate-500">Semua kegiatan dan penggunaan ruangan pada tanggal tersebut.</p>
              </div>
              <button type="button" onClick={() => setSelectedCalendarDate(null)} className="text-slate-400 hover:text-slate-700"><X className="h-5 w-5" /></button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto space-y-3">
              {bookings.filter(b => b.eventDate === selectedCalendarDate).length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">Tidak ada pemesanan ruangan pada tanggal ini.</div>
              ) : (
                bookings.filter(b => b.eventDate === selectedCalendarDate).map((b) => (
                  <div key={b.id} className="rounded-xl border border-amber-200 bg-amber-50/30 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900 text-sm">{b.bookingCode}</span>
                        <span className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          b.status === "Disetujui" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                          b.status === "Ditolak" ? "bg-red-50 text-red-700 border border-red-200" :
                          b.status === "Batal" ? "bg-slate-100 text-slate-600 border border-slate-200" :
                          "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}>{b.status}</span>
                      </div>
                      <Button type="button" size="sm" onClick={() => { setSelectedCalendarDate(null); openEditModal(b); }} className="bg-[#17233d] text-white hover:bg-[#223252] text-xs h-8">
                        Kelola / Ubah
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                      <div>
                        <p><strong className="text-slate-900">Pemohon:</strong> {b.applicantName} ({b.applicantPhone})</p>
                        <p><strong className="text-slate-900">Keperluan:</strong> {b.eventPurpose}</p>
                      </div>
                      <div>
                        <p><strong className="text-slate-900">Waktu:</strong> Pukul {b.startTime} - {b.endTime}</p>
                        <p><strong className="text-slate-900">Ruangan:</strong> {b.rooms?.map((r: any) => `${r.roomName} (${r.branch})`).join(", ") || "-"}</p>
                      </div>
                    </div>
                    {b.adminNotes && (
                      <div className="text-[11px] text-amber-900 bg-amber-100/60 rounded p-2">
                        <strong>Catatan Pengelola:</strong> {b.adminNotes}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setSelectedCalendarDate(null)} className="text-xs">Tutup</Button>
            </div>
          </div>
        </div>
      )}

      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-slate-900">Kelola & Edit Pemesanan: {selectedBooking.bookingCode}</h3>
              <button type="button" onClick={() => setSelectedBooking(null)} className="text-slate-400 hover:text-slate-700"><X className="h-5 w-5" /></button>
            </div>
            
            <div className="rounded-xl bg-amber-50/50 p-3 text-xs text-slate-700 space-y-1">
              <p><strong className="text-slate-900">Pemohon:</strong> {selectedBooking.applicantName} ({selectedBooking.applicantPhone})</p>
              <p><strong className="text-slate-900">Keperluan:</strong> {selectedBooking.eventPurpose} {selectedBooking.organization ? `(${selectedBooking.organization})` : ""}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Tanggal</Label>
                <Input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className="h-10 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Jam Mulai</Label>
                <Input type="time" value={editStartTime} onChange={(e) => setEditStartTime(e.target.value)} className="h-10 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Jam Selesai</Label>
                <Input type="time" value={editEndTime} onChange={(e) => setEditEndTime(e.target.value)} className="h-10 text-xs" />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Status Pemesanan</Label>
              <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none">
                <option value="Pending">Pending</option>
                <option value="Disetujui">Disetujui</option>
                <option value="Ditolak">Ditolak</option>
                <option value="Batal">Batal</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Pilih Ruangan (Bisa pilih lebih dari satu atau dialihkan)</Label>
              <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 p-2 space-y-1">
                {catalogs.map((c: any) => {
                  const isChecked = editRoomIds.includes(c.id);
                  return (
                    <div key={c.id} onClick={() => toggleRoomId(c.id)} className={`flex items-center justify-between rounded-lg p-2 text-xs cursor-pointer ${isChecked ? 'bg-amber-100/70 border border-amber-300 font-semibold text-amber-900' : 'hover:bg-slate-50 text-slate-700'}`}>
                      <span>{c.roomName} <span className="text-[10px] text-slate-500">({c.branch} - Kap: {c.capacity})</span></span>
                      <span className={`h-4 w-4 rounded border flex items-center justify-center ${isChecked ? 'bg-amber-700 border-amber-700 text-white' : 'border-slate-300'}`}>{isChecked ? '✓' : ''}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Catatan / Alasan Perubahan / Alasan Penolakan</Label>
              <textarea value={actionNotes} onChange={(e) => setActionNotes(e.target.value)} placeholder="Tulis catatan untuk pemohon..." className="min-h-20 w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-700 outline-none" />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setSelectedBooking(null)} className="text-xs">Batal</Button>
              <Button type="button" disabled={updateDetailsMutation.isPending || updateStatusMutation.isPending} onClick={() => {
                updateDetailsMutation.mutate({
                  bookingId: selectedBooking.id,
                  eventDate: editDate,
                  startTime: editStartTime,
                  endTime: editEndTime,
                  roomIds: editRoomIds,
                  status: editStatus,
                  adminNotes: actionNotes,
                });
              }} className="bg-[#17233d] text-white hover:bg-[#223252] text-xs">
                Simpan Perubahan Jadwal & Ruangan
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
