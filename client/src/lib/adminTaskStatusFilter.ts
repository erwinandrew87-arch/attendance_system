export type AdminTaskStatusFilter = "Semua status" | "Dalam Proses" | "Submit Done" | "Tertunda" | "Selesai" | "Terlambat";

type AdminTaskStatusRecord = {
  status?: string | null;
  dueDate?: string | null;
  isDelayedForOther?: number | boolean | null;
};

function isPastDue(dueDate: string | null | undefined): boolean {
  if (!dueDate) return false;
  const due = new Date(`${dueDate}T23:59:59`);
  return !Number.isNaN(due.getTime()) && due.getTime() < Date.now();
}

/**
 * Admin uses "Dalam Proses" as a grouped view. Stored task data can use the
 * current values (Belum Mulai / Sedang Dikerjakan) or older legacy values.
 */
export function matchesAdminTaskStatusFilter(
  task: AdminTaskStatusRecord,
  filter: AdminTaskStatusFilter | string,
): boolean {
  const status = String(task.status ?? "").trim();
  if (filter === "Semua status") return true;
  if (filter === "Dalam Proses") {
    return ["Belum Mulai", "Sedang Dikerjakan", "Dalam Proses", "Draft"].includes(status);
  }
  if (filter === "Tertunda") {
    return status === "Tertunda" || Boolean(task.isDelayedForOther);
  }
  if (filter === "Terlambat") {
    return status === "Terlambat" || (status !== "Selesai" && status !== "Tertunda" && isPastDue(task.dueDate));
  }
  return status === filter;
}
