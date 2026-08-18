export function normalizeRevisionCount(value: number | null | undefined): number {
  return Math.max(0, Math.floor(Number(value ?? 0)));
}

export function qualityScoreFromRevisions(value: number | null | undefined): number {
  return Math.max(1, 5 - normalizeRevisionCount(value));
}

export function returnForRevision(value: number | null | undefined) {
  const revisionCount = normalizeRevisionCount(value) + 1;
  return { revisionCount, kpiQualityScore: qualityScoreFromRevisions(revisionCount) };
}

export function approveTask(value: number | null | undefined) {
  const revisionCount = normalizeRevisionCount(value);
  return { revisionCount, kpiQualityScore: qualityScoreFromRevisions(revisionCount) };
}

export function isExcludedFromKpi(status: string, delayedForOther?: number | null): boolean {
  return status === "Tertunda" || Boolean(delayedForOther);
}

export function timelinessScoreFromDates(dueDate: string, completedAt: Date): number {
  const due = new Date(`${dueDate}T23:59:59Z`).getTime();
  const completed = completedAt.getTime();
  if (!Number.isFinite(due) || !Number.isFinite(completed) || completed <= due) return 5;
  const lateDays = Math.ceil((completed - due) / 86400000);
  return Math.max(1, 5 - lateDays);
}

export const QUALITY_RULES = [
  { revisionCount: 0, score: 5 },
  { revisionCount: 1, score: 4 },
  { revisionCount: 2, score: 3 },
  { revisionCount: 3, score: 2 },
  { revisionCount: 4, score: 1 },
] as const;

export const QUALITY_WEIGHT = 20;
export const QUALITY_LABEL = "Kualitas Hasil Kerja";
