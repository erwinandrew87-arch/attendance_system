import { describe, expect, it } from "vitest";
import { approveTask, documentationScoreFromEvidence, isExcludedFromKpi, qualityScoreFromRevisions, responsivenessScoreFromDates, returnForRevision, timelinessScoreFromDates, weightedKpiAverage } from "./kpiQuality";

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

  it("awards full punctuality score when completed by the deadline", () => {
    expect(timelinessScoreFromDates("2026-08-20", new Date("2026-08-20T23:59:59Z"))).toBe(5);
    expect(timelinessScoreFromDates("2026-08-20", new Date("2026-08-19T10:00:00Z"))).toBe(5);
  });

  it("reduces punctuality score by each late day but floors at one", () => {
    expect(timelinessScoreFromDates("2026-08-20", new Date("2026-08-21T10:00:00Z"))).toBe(4);
    expect(timelinessScoreFromDates("2026-08-20", new Date("2026-08-23T10:00:00Z"))).toBe(2);
    expect(timelinessScoreFromDates("2026-08-20", new Date("2026-09-01T10:00:00Z"))).toBe(1);
  });

  it("scores responsiveness from assignment-to-start delay", () => {
    expect(responsivenessScoreFromDates("2026-08-18T08:00:00Z", "2026-08-18T10:00:00Z")).toBe(5);
    expect(responsivenessScoreFromDates("2026-08-18T08:00:00Z", "2026-08-19T08:00:00Z")).toBe(4);
    expect(responsivenessScoreFromDates("2026-08-18T08:00:00Z", null)).toBe(1);
  });

  it("scores documentation from notes and proof evidence", () => {
    expect(documentationScoreFromEvidence({ proofPhotoUrl: "https://example.com/proof.jpg", taskNotes: "Selesai" })).toBe(5);
    expect(documentationScoreFromEvidence({ activityCount: 2 })).toBe(3);
    expect(documentationScoreFromEvidence({})).toBe(1);
  });

  it("combines all six indicators using the agreed weights", () => {
    expect(weightedKpiAverage({ timeliness: 5, quality: 4, responsiveness: 3, documentation: 2, communication: 5, creativity: 4 })).toBe(3.9);
  });
});
