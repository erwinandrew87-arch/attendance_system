export const TASK_PRIORITIES = ["Rendah", "Sedang", "Tinggi", "Darurat"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export type RoutineFrequency = "Harian" | "Mingguan" | "Bulanan";

export type EventChecklistItemDraft = {
  categoryName: string;
  subCategoryName: string;
  itemName: string;
  staffId: string;
  staffName: string;
};

export type AdminTaskFormState = {
  title: string;
  description: string;
  staffId: string;
  staffName: string;
  subCategoryName?: string;
  priority: TaskPriority;
  dueDate: string;
  routineStartDate: string;
  routineEndDate: string;
  routineFrequency: RoutineFrequency;
  routineDetail: string;
  isRoutine: boolean;
  checklistItems?: EventChecklistItemDraft[];
};

export type AdminTaskPayload = {
  title: string;
  description?: string;
  categoryId: number;
  dueDate: string;
  priority: TaskPriority;
  staffId?: string;
  staffName?: string;
  isRecurring: number;
  checklistItems?: EventChecklistItemDraft[];
};

export function buildAdminTaskPayload(form: AdminTaskFormState, categoryId: number): AdminTaskPayload {
  const title = form.title.trim();
  const description = form.description.trim();
  const staffId = form.staffId.trim();
  const staffName = form.staffName.trim();
  const dueDate = (form.isRoutine ? form.routineStartDate : form.dueDate).trim();
  const subCategoryNote = form.subCategoryName?.trim() ? `\nSubkategori: ${form.subCategoryName.trim()}.` : "";
  const checklistItems = (form.checklistItems ?? [])
    .filter((item) => item.itemName.trim())
    .map((item) => ({
      categoryName: item.categoryName.trim() || "Umum",
      subCategoryName: item.subCategoryName.trim(),
      itemName: item.itemName.trim(),
      staffId: item.staffId.trim(),
      staffName: item.staffName.trim(),
    }));

  if (!title) throw new Error("Nama tugas wajib diisi.");
  if (!description) throw new Error("Deskripsi pekerjaan wajib diisi.");
  if (!Number.isInteger(categoryId) || categoryId < 1) throw new Error("Pilih kategori tugas.");
  if (!dueDate) throw new Error(form.isRoutine ? "Tanggal mulai tugas rutin wajib diisi." : "Deadline tugas wajib diisi.");
  if (checklistItems.length === 0 && (!staffId || !staffName)) {
    throw new Error("Pilih karyawan yang dituju.");
  }
  if (checklistItems.some((item) => !item.staffId || !item.staffName)) {
    throw new Error("Pilih staff penanggung jawab untuk setiap item checklist acara.");
  }

  const routineNotes = form.isRoutine
    ? `\n\nJadwal rutin: ${form.routineFrequency} — ${form.routineDetail.trim() || "sesuai pengaturan"}.` +
      (form.routineEndDate.trim() ? ` Berakhir ${form.routineEndDate.trim()}.` : "")
    : "";

  return {
    title,
    description: `${description}${subCategoryNote}${routineNotes}`,
    categoryId,
    dueDate,
    priority: form.priority,
    ...(staffId && staffName ? { staffId, staffName } : {}),
    isRecurring: form.isRoutine ? 1 : 0,
    ...(checklistItems.length > 0 ? { checklistItems } : {}),
  };
}
