import { describe, expect, it } from "vitest";
import { buildAdminTaskPayload, type AdminTaskFormState } from "./adminTaskForm";

const baseForm: AdminTaskFormState = {
  title: "  Persiapan ibadah  ",
  description: "  Menyiapkan ruang dan perangkat.  ",
  staffId: "42",
  staffName: "Florence",
  priority: "Tinggi",
  dueDate: "2026-08-20",
  routineStartDate: "2026-08-18",
  routineEndDate: "2026-12-31",
  routineFrequency: "Mingguan",
  routineDetail: "Setiap Senin",
  isRoutine: false,
  eventAt: "2026-08-20T10:00",
};

describe("buildAdminTaskPayload", () => {
  it("builds a one-time task payload with the deadline", () => {
    expect(buildAdminTaskPayload(baseForm, 7)).toEqual({
      title: "Persiapan ibadah",
      description: "Menyiapkan ruang dan perangkat.",
      categoryId: 7,
      dueDate: "2026-08-20",
      priority: "Tinggi",
      staffId: "42",
      staffName: "Florence",
      isRecurring: 0,
    });
  });

  it("preserves a selected subcategory in the task description", () => {
    const payload = buildAdminTaskPayload({ ...baseForm, subCategoryName: "Multimedia" }, 7);
    expect(payload.description).toContain("Subkategori: Multimedia.");
  });

  it("includes normalized event checklist items when supplied", () => {
    const payload = buildAdminTaskPayload({
      ...baseForm,
      checklistItems: [
        { categoryName: " Media ", subCategoryName: " Soundsystem ", itemName: " Mic ", staffId: "11", staffName: " Erwin " },
        { categoryName: "Gedung", subCategoryName: "", itemName: "Bangku", staffId: "12", staffName: "Ida" },
        { categoryName: "Media", subCategoryName: "", itemName: "   ", staffId: "13", staffName: "Reynhard" },
      ],
    }, 7);

    expect(payload.checklistItems).toEqual([
      { categoryName: "Media", subCategoryName: "Soundsystem", itemName: "Mic", staffId: "11", staffName: "Erwin" },
      { categoryName: "Gedung", subCategoryName: "", itemName: "Bangku", staffId: "12", staffName: "Ida" },
    ]);
    expect(payload.eventAt).toBe("2026-08-20T10:00");
  });

  it("allows an event to assign separate checklist sections without one main assignee", () => {
    const payload = buildAdminTaskPayload({
      ...baseForm,
      staffId: "",
      staffName: "",
      checklistItems: [
        { categoryName: "Media", subCategoryName: "Soundsystem", itemName: "Mic", staffId: "11", staffName: "Erwin" },
        { categoryName: "Media", subCategoryName: "Multimedia", itemName: "Kamera", staffId: "12", staffName: "Reynhard" },
      ],
    }, 7);
    expect(payload.staffId).toBeUndefined();
    expect(payload.checklistItems?.map((item) => item.staffName)).toEqual(["Erwin", "Reynhard"]);
  });

  it("builds a recurring task payload with its schedule in the description", () => {
    const payload = buildAdminTaskPayload({ ...baseForm, isRoutine: true }, 7);
    expect(payload.isRecurring).toBe(1);
    expect(payload.dueDate).toBe("2026-08-18");
    expect(payload.description).toContain("Jadwal rutin: Mingguan — Setiap Senin.");
    expect(payload.description).toContain("Berakhir 2026-12-31.");
  });

  it("rejects incomplete assignment data", () => {
    expect(() => buildAdminTaskPayload({ ...baseForm, staffId: "", staffName: "" }, 7)).toThrow("Pilih karyawan");
    expect(() => buildAdminTaskPayload({ ...baseForm, isRoutine: true, routineStartDate: "" }, 7)).toThrow("Tanggal mulai");
    expect(() => buildAdminTaskPayload(baseForm, 0)).toThrow("Pilih kategori");
    expect(() => buildAdminTaskPayload({ ...baseForm, checklistItems: [{ categoryName: "Media", subCategoryName: "", itemName: "Mic", staffId: "", staffName: "" }] }, 7)).toThrow("Pilih staff penanggung jawab");
    expect(() => buildAdminTaskPayload({ ...baseForm, eventAt: "", checklistItems: [{ categoryName: "Media", subCategoryName: "", itemName: "Mic", staffId: "11", staffName: "Erwin" }] }, 7)).toThrow("tanggal dan jam mulai acara");
  });
});
