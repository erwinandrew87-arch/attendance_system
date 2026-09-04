import { describe, expect, it } from "vitest";
import { completedTaskMatchesPeriod, formatPeriodLabel, normalizePeriodDate, taskMatchesPeriod } from "./taskPeriod";

describe("task period helpers", () => {
  it("normalizes date-only values without timezone shifting", () => {
    expect(normalizePeriodDate("2026-08-01T23:45:00.000Z")).toBe("2026-08-01");
    expect(normalizePeriodDate("15/08/2026")).toBe("2026-08-15");
  });

  it("uses an inclusive date range for report tasks", () => {
    expect(taskMatchesPeriod({ dueDate: "2026-08-01" }, "2026-08-01", "2026-08-31")).toBe(true);
    expect(taskMatchesPeriod({ completedAt: "2026-08-31" }, "2026-08-01", "2026-08-31")).toBe(true);
    expect(taskMatchesPeriod({ dueDate: "2026-09-01" }, "2026-08-01", "2026-08-31")).toBe(false);
  });

  it("filters Staff history by completion date before falling back to deadline", () => {
    expect(completedTaskMatchesPeriod({ completedAt: "2026-08-20", dueDate: "2026-09-01" }, "2026-08-01", "2026-08-31")).toBe(true);
    expect(completedTaskMatchesPeriod({ completedAt: "2026-09-01", dueDate: "2026-08-20" }, "2026-08-01", "2026-08-31")).toBe(false);
    expect(completedTaskMatchesPeriod({ dueDate: "2026-08-20" }, "2026-08-01", "2026-08-31")).toBe(true);
  });

  it("formats the selected range for Indonesian report labels", () => {
    expect(formatPeriodLabel("2026-08-01", "2026-08-31")).toContain("01 Agu");
    expect(formatPeriodLabel("2026-08-01", "2026-08-31")).toContain("31 Agu");
  });
});
