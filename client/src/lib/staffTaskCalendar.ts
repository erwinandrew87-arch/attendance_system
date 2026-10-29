export type StaffTaskCalendarItem = {
  id: number;
  title: string;
  description?: string | null;
  dueDate: string;
  completedAt?: string | Date | null;
  finishedAt?: string | Date | null;
  createdAt?: string | Date | null;
  status: string;
  priority: string;
  isRecurring?: number | null;
  adminReviewNotes?: string | null;
  proofPhotoUrl?: string | null;
  eventAt?: string | Date | null;
  submittedAt?: string | Date | null;
  revisionCount?: number | null;
  kpiQualityScore?: number | null;
  kpiTimelinessScore?: number | null;
  kpiResponsivenessScore?: number | null;
  kpiDocumentationScore?: number | null;
  kpiAccuracyScore?: number | null;
  kpiCommunicationScore?: number | null;
  kpiCreativityScore?: number | null;
  kpiScore?: string | null;
  activities?: any[];
  checklistItems?: Array<{
    id: number;
    categoryName: string;
    subCategoryName?: string | null;
    itemName: string;
    status: "Belum dicek" | "Ready" | "Tidak Ready";
    checkedAt?: string | Date | null;
  }>;
};

export function getStaffTaskDateKey(dueDate: string | null | undefined) {
  const value = String(dueDate ?? "").trim();
  if (!value) return "";
  const isoDate = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoDate) return isoDate[1];

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
}

export function groupStaffTasksByDate<T extends StaffTaskCalendarItem>(tasks: T[]) {
  const grouped = new Map<string, T[]>();
  for (const task of tasks) {
    const dateKey = getStaffTaskDateKey(task.dueDate);
    if (!dateKey) continue;
    const dayTasks = grouped.get(dateKey) ?? [];
    dayTasks.push(task);
    grouped.set(dateKey, dayTasks);
  }
  return grouped;
}
