import { describe, expect, it } from "vitest";
import { approveTask, isExcludedFromKpi, qualityScoreFromRevisions, returnForRevision } from "./kpiQuality";

describe("revision-based quality KPI", () => {
  it("maps revisions to the agreed 5-to-1 scale", () => {
    expect([0, 1, 2, 3, 4, 8].map(qualityScoreFromRevisions)).toEqual([5, 4, 3, 2, 1, 1]);
  });

  it("increments revision count when work is returned", () => {
    expect(returnForRevision(0)).toEqual({ revisionCount: 1, kpiQualityScore: 4 });
    expect(returnForRevision(3)).toEqual({ revisionCount: 4, kpiQualityScore: 1 });
  });

  it("keeps the count and recalculates the same score on approval", () => {
    expect(approveTask(2)).toEqual({ revisionCount: 2, kpiQualityScore: 3 });
    expect(approveTask(undefined)).toEqual({ revisionCount: 0, kpiQualityScore: 5 });
  });

  it("excludes delayed tasks from KPI", () => {
    expect(isExcludedFromKpi("Tertunda", 0)).toBe(true);
    expect(isExcludedFromKpi("Selesai", 1)).toBe(true);
    expect(isExcludedFromKpi("Selesai", 0)).toBe(false);
  });
});
