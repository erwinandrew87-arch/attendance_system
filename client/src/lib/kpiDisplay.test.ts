import { describe, expect, it } from "vitest";
import { formatKpiScore, isAdminReviewedTask, reviewedMetricPercent } from "./kpiDisplay";

describe("Admin KPI display gating", () => {
  it("does not treat a staff submission as an admin-reviewed task", () => {
    expect(isAdminReviewedTask({
      status: "Submit Done",
      kpiScore: null,
      kpiQualityScore: 5,
      kpiResponsivenessScore: 5,
    })).toBe(false);
  });

  it("does not treat status Selesai without the final review marker as reviewed", () => {
    expect(isAdminReviewedTask({
      status: "Selesai",
      kpiScore: null,
      kpiQualityScore: 4,
      kpiResponsivenessScore: 3,
    })).toBe(false);
    expect(reviewedMetricPercent([{ status: "Selesai", kpiScore: null, kpiQualityScore: 4 }], "kpiQualityScore")).toBeNull();
  });

  it("converts only reviewed final scores to percentages", () => {
    const tasks = [
      { status: "Belum Mulai", kpiScore: null, kpiQualityScore: 5 },
      { status: "Submit Done", kpiScore: null, kpiQualityScore: 4 },
      { status: "Selesai", completedAt: "2026-08-20T02:00:00.000Z", kpiScore: "4.0/5", kpiQualityScore: 4, kpiResponsivenessScore: 3 },
    ];
    expect(reviewedMetricPercent(tasks, "kpiQualityScore")).toBe(80);
    expect(reviewedMetricPercent(tasks, "kpiResponsivenessScore")).toBe(60);
  });

  it("returns null when there are no reviewed tasks, never a default percentage", () => {
    expect(reviewedMetricPercent([], "kpiQualityScore")).toBeNull();
  });
});

describe("formatKpiScore", () => {
  it("removes floating-point artifacts and omits decimals for whole scores", () => {
    expect(formatKpiScore(61.99999999999999)).toBe("62");
    expect(formatKpiScore(2)).toBe("2");
  });

  it("keeps one meaningful decimal for fractional scores", () => {
    expect(formatKpiScore(2.35)).toBe("2,4");
    expect(formatKpiScore("4.0")).toBe("4");
  });

  it("returns an em dash for missing or invalid values", () => {
    expect(formatKpiScore(null)).toBe("—");
    expect(formatKpiScore("not-a-number")).toBe("—");
  });
});
