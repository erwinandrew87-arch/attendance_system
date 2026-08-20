import { describe, expect, it } from "vitest";
import { isFinalAdminReviewedTask, sanitizeTaskKpiResponse } from "./kpiResponse";

describe("server KPI response sanitization", () => {
  it.each(["Belum Mulai", "Sedang Dikerjakan", "Tertunda", "Submit Done"])(
    "clears KPI fields for unreviewed task status %s",
    (status) => {
      const task = sanitizeTaskKpiResponse({
        id: 1,
        title: "Task",
        status,
        completedAt: null,
        kpiScore: "5/5",
        kpiQualityScore: 5,
        kpiTimelinessScore: 5,
        kpiResponsivenessScore: 4,
        kpiDocumentationScore: 4,
      });

      expect(isFinalAdminReviewedTask(task)).toBe(false);
      expect(task.kpiScore).toBeNull();
      expect(task.kpiQualityScore).toBe(0);
      expect(task.kpiTimelinessScore).toBe(0);
      expect(task.kpiResponsivenessScore).toBe(0);
      expect(task.kpiDocumentationScore).toBe(0);
      expect(task.title).toBe("Task");
    },
  );

  it("clears legacy Selesai rows that have no completion timestamp", () => {
    const task = sanitizeTaskKpiResponse({
      status: "Selesai",
      completedAt: null,
      kpiScore: "6/5",
      kpiQualityScore: 5,
      kpiTimelinessScore: 5,
      kpiResponsivenessScore: 4,
    });

    expect(isFinalAdminReviewedTask(task)).toBe(false);
    expect(task.kpiScore).toBeNull();
    expect(task.kpiQualityScore).toBe(0);
    expect(task.kpiResponsivenessScore).toBe(0);
  });

  it("keeps only a valid finalized admin review score", () => {
    const task = sanitizeTaskKpiResponse({
      status: "Selesai",
      completedAt: new Date("2026-08-20T02:00:00.000Z"),
      kpiScore: "4.5/5",
      kpiQualityScore: 4,
      kpiTimelinessScore: 5,
      kpiResponsivenessScore: 3,
      kpiDocumentationScore: 4,
    });

    expect(isFinalAdminReviewedTask(task)).toBe(true);
    expect(task.kpiScore).toBe("4.5/5");
    expect(task.kpiQualityScore).toBe(4);
    expect(task.kpiResponsivenessScore).toBe(3);
  });
});
