import { describe, expect, it } from "vitest";
import { getStaffTaskDateKey, groupStaffTasksByDate } from "./staffTaskCalendar";

describe("staff task calendar helpers", () => {
  it("normalizes ISO dates and ignores invalid dates", () => {
    expect(getStaffTaskDateKey("2026-08-25")).toBe("2026-08-25");
    expect(getStaffTaskDateKey("2026-08-25T16:00:00.000Z")).toBe("2026-08-25");
    expect(getStaffTaskDateKey("not-a-date")).toBe("");
  });

  it("groups tasks by deadline date while preserving task order", () => {
    const tasks = [
      { id: 1, title: "Doa pagi", dueDate: "2026-08-25", status: "Dalam Proses", priority: "Sedang" },
      { id: 2, title: "Laporan", dueDate: "2026-08-25", status: "Submit Done", priority: "Tinggi" },
      { id: 3, title: "Rapat", dueDate: "2026-08-26", status: "Selesai", priority: "Rendah" },
      { id: 4, title: "Tanpa tanggal", dueDate: "", status: "Draft", priority: "Sedang" },
    ];

    const grouped = groupStaffTasksByDate(tasks);
    expect(grouped.get("2026-08-25")?.map((task) => task.id)).toEqual([1, 2]);
    expect(grouped.get("2026-08-26")?.map((task) => task.title)).toEqual(["Rapat"]);
    expect(grouped.has("")).toBe(false);
  });
});
