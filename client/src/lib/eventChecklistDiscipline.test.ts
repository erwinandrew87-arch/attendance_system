import { describe, expect, it } from "vitest";
import {
  formatJakartaEventDateTime,
  getChecklistDisciplineStats,
  getEventChecklistCutoff,
  isEventChecklistSubmissionOpen,
  parseJakartaDateTimeInput,
} from "@shared/eventChecklistDiscipline";

describe("event checklist discipline", () => {
  it("stores Jakarta event input as the correct UTC instant and closes exactly 30 minutes beforehand", () => {
    const eventAt = parseJakartaDateTimeInput("2026-12-24T10:00");
    expect(eventAt?.toISOString()).toBe("2026-12-24T03:00:00.000Z");
    expect(getEventChecklistCutoff(eventAt)?.toISOString()).toBe("2026-12-24T02:30:00.000Z");
    const task = { eventAt, checklistItems: [{}] };
    expect(isEventChecklistSubmissionOpen(task, new Date("2026-12-24T02:29:59.999Z"))).toBe(true);
    expect(isEventChecklistSubmissionOpen(task, new Date("2026-12-24T02:30:00.000Z"))).toBe(false);
    expect(formatJakartaEventDateTime(eventAt)).toContain("10.00");
  });

  it("counts only passed-cutoff checklist assignments and alerts below 50 percent", () => {
    const stats = getChecklistDisciplineStats([
      { eventAt: "2026-12-24T03:00:00.000Z", submittedAt: "2026-12-24T02:20:00.000Z", checklistItems: [{}] },
      { eventAt: "2026-12-25T03:00:00.000Z", submittedAt: null, checklistItems: [{}] },
      { eventAt: "2026-12-27T03:00:00.000Z", checklistItems: [{}] },
      { eventAt: "2026-12-28T03:00:00.000Z", submittedAt: "2026-12-28T02:20:00.000Z", checklistItems: [{}], status: "Tertunda" },
    ], { now: new Date("2026-12-26T04:00:00.000Z") });
    expect(stats).toEqual({ total: 2, timely: 1, notTimely: 1, percent: 50, needsAttention: false });

    const attention = getChecklistDisciplineStats([
      { eventAt: "2026-12-24T03:00:00.000Z", checklistItems: [{}] },
      { eventAt: "2026-12-25T03:00:00.000Z", submittedAt: "2026-12-25T02:45:00.000Z", checklistItems: [{}] },
    ], { now: new Date("2026-12-26T04:00:00.000Z") });
    expect(attention).toMatchObject({ total: 2, timely: 0, notTimely: 2, percent: 0, needsAttention: true });
  });

  it("returns no score before an event cutoff exists", () => {
    expect(getChecklistDisciplineStats([
      { eventAt: "2026-12-31T03:00:00.000Z", checklistItems: [{}] },
      { eventAt: null, checklistItems: [{}] },
    ], { now: new Date("2026-12-30T03:00:00.000Z") })).toEqual({ total: 0, timely: 0, notTimely: 0, percent: null, needsAttention: false });
  });
});
