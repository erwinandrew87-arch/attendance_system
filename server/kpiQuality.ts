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

export type DocumentationEvidence = {
  proofPhotoUrl?: string | null;
  taskNotes?: string | null;
  activityNotesCount?: number | null;
  activityCount?: number | null;
};

export function responsivenessScoreFromDates(createdAt: Date | string | null | undefined, startedAt: Date | string | null | undefined): number {
  if (!startedAt) return 1;
  const assigned = new Date(createdAt ?? "").getTime();
  const started = new Date(startedAt).getTime();
  if (!Number.isFinite(assigned) || !Number.isFinite(started) || started <= assigned) return 5;
  const elapsedHours = (started - assigned) / 3600000;
  if (elapsedHours <= 4) return 5;
  if (elapsedHours <= 24) return 4;
  if (elapsedHours <= 72) return 3;
  if (elapsedHours <= 168) return 2;
  return 1;
}

export function documentationScoreFromEvidence(evidence: DocumentationEvidence): number {
  const hasPhoto = Boolean(String(evidence.proofPhotoUrl ?? "").trim());
  const hasNotes = Boolean(String(evidence.taskNotes ?? "").trim())
    || Number(evidence.activityNotesCount ?? 0) > 0;
  if (hasPhoto && hasNotes) return 5;
  if (hasPhoto || hasNotes || Number(evidence.activityCount ?? 0) > 0) return 3;
  return 1;
}

export type AutomaticKpiMetrics = {
  timeliness: number;
  quality: number;
  responsiveness: number;
  documentation: number;
  communication: number;
  creativity: number;
};

export function weightedKpiAverage(metrics: AutomaticKpiMetrics): number {
  const weighted = metrics.timeliness * 20
    + metrics.quality * 20
    + metrics.responsiveness * 15
    + metrics.documentation * 15
    + metrics.communication * 15
    + metrics.creativity * 15;
  return Number((weighted / 100).toFixed(1));
}

export function kpiMetricsFromTask(input: {
  status: string;
  isDelayedForOther?: number | null;
  dueDate: string;
  completedAt?: Date | string | null;
  createdAt?: Date | string | null;
  startedAt?: Date | string | null;
  revisionCount?: number | null;
  proofPhotoUrl?: string | null;
  taskNotes?: string | null;
  activityNotesCount?: number | null;
  activityCount?: number | null;
  communication: number;
  creativity: number;
}): AutomaticKpiMetrics {
  if (isExcludedFromKpi(input.status, input.isDelayedForOther)) {
    return { timeliness: 0, quality: 0, responsiveness: 0, documentation: 0, communication: 0, creativity: 0 };
  }
  const completedAt = input.completedAt ? new Date(input.completedAt) : new Date();
  return {
    timeliness: timelinessScoreFromDates(input.dueDate, completedAt),
    quality: qualityScoreFromRevisions(input.revisionCount),
    responsiveness: responsivenessScoreFromDates(input.createdAt, input.startedAt),
    documentation: documentationScoreFromEvidence(input),
    communication: Math.max(1, Math.min(5, Math.round(input.communication))),
    creativity: Math.max(1, Math.min(5, Math.round(input.creativity))),
  };
}
