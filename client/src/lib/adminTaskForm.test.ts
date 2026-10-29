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
        { categoryName: " Media ", subCategoryName: " Soundsystem ", itemName: " Mic " },
        { categoryName: "Gedung", subCategoryName: "", itemName: "Bangku" },
        { categoryName: "Media", subCategoryName: "", itemName: "   " },
      ],
    }, 7);

    expect(payload.checklistItems).toEqual([
      { categoryName: "Media", subCategoryName: "Soundsystem", itemName: "Mic" },
      { categoryName: "Gedung", subCategoryName: undefined, itemName: "Bangku" },
    ]);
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
  });
});
