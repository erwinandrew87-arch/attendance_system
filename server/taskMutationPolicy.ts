export type TaskActorRole = "admin" | "user" | string | null | undefined;

export const STAFF_TASK_EDITABLE_FIELDS = ["title", "description"] as const;
export const DEFAULT_MANUAL_KPI_SCORE = 3;

export function canDeleteTask(role: TaskActorRole): boolean {
  return role === "admin";
}

export function canReturnTaskForRevision(task: { status?: string | null; revisionCount?: number | null }): boolean {
  return task.status !== "Selesai" && !(Number(task.revisionCount ?? 0) > 0 && task.status === "Sedang Dikerjakan");
}

export function isTaskKpiFinalized(task: { status?: string | null; completedAt?: unknown; kpiScore?: string | null }): boolean {
  return task.status === "Selesai" && Boolean(task.completedAt) && /^\d+(?:\.\d+)?\/5$/.test(String(task.kpiScore ?? ""));
}

export function buildStaffTaskUpdate(input: { title: string; description?: string | null }) {
  return {
    title: input.title.trim(),
    description: input.description?.trim() || null,
  };
}

export function buildAdminTaskUpdate(input: {
  title: string;
  description?: string | null;
  dueDate: string;
  priority: "Rendah" | "Sedang" | "Tinggi" | "Darurat";
  adminReviewNotes?: string | null;
}, existingAdminReviewNotes?: string | null) {
  return {
    ...buildStaffTaskUpdate(input),
    dueDate: input.dueDate,
    priority: input.priority,
    adminReviewNotes: input.adminReviewNotes?.trim() || existingAdminReviewNotes || null,
  };
}
