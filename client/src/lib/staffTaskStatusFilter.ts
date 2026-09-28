export const STAFF_TASK_STATUS_FILTERS = [
  { value: "Aktif", label: "Tugas aktif" },
  { value: "Semua", label: "Semua status" },
  { value: "Belum Mulai", label: "Belum mulai" },
  { value: "Sedang Dikerjakan", label: "Sedang dikerjakan" },
  { value: "Submit Done", label: "Menunggu review" },
  { value: "Selesai", label: "Selesai" },
  { value: "Tertunda", label: "Tertunda" },
  { value: "Lainnya", label: "Status lainnya" },
] as const;

export type StaffTaskStatusFilter = (typeof STAFF_TASK_STATUS_FILTERS)[number]["value"];

const KNOWN_TASK_STATUSES = new Set([
  "Belum Mulai",
  "Sedang Dikerjakan",
  "Submit Done",
  "Selesai",
  "Tertunda",
]);

export function matchesStaffTaskStatusFilter(status: string | null | undefined, filter: StaffTaskStatusFilter): boolean {
  const normalizedStatus = status ?? "";
  if (filter === "Aktif") return normalizedStatus !== "Selesai";
  if (filter === "Semua") return true;
  if (filter === "Lainnya") return !KNOWN_TASK_STATUSES.has(normalizedStatus);
  return normalizedStatus === filter;
}

export function getStaffTaskStatusLabel(status: string | null | undefined): string {
  if (status === "Submit Done") return "Menunggu Review";
  if (status === "Belum Mulai") return "Belum Mulai";
  if (status === "Sedang Dikerjakan") return "Sedang Dikerjakan";
  if (status === "Tertunda") return "Tertunda";
  if (status === "Selesai") return "Selesai";
  return status || "Status Lainnya";
}
