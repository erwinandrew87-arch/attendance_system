export type TaskKpiResponse = {
  status?: string | null;
  completedAt?: Date | string | null;
  kpiScore?: string | null;
  kpiAccuracyScore?: number | null;
  kpiCommunicationScore?: number | null;
  kpiCreativityScore?: number | null;
  kpiQualityScore?: number | null;
  kpiTimelinessScore?: number | null;
  kpiResponsivenessScore?: number | null;
  kpiDocumentationScore?: number | null;
  [key: string]: unknown;
};

/**
 * Only a task finalized by the admin review procedure is allowed to expose
 * KPI values to the UI. Legacy rows can contain a status or score that looks
 * completed but have no final completion timestamp, so those rows are not
 * eligible for KPI display.
 */
export function isFinalAdminReviewedTask(task: TaskKpiResponse): boolean {
  if (task.status !== "Selesai" || task.completedAt == null) return false;
  if (typeof task.kpiScore !== "string") return false;
  const match = task.kpiScore.trim().match(/^([0-5](?:\.\d+)?)\/5$/);
  return match != null && Number(match[1]) >= 0 && Number(match[1]) <= 5;
}

/**
 * Preserve normal task fields while clearing all KPI fields for unreviewed
 * tasks. This prevents historical/default values such as 80% or 100% from
 * reaching either Admin or Staff clients.
 */
export function sanitizeTaskKpiResponse<T extends TaskKpiResponse>(task: T): T {
  if (isFinalAdminReviewedTask(task)) return task;
  return {
    ...task,
    kpiScore: null,
    kpiAccuracyScore: 0,
    kpiCommunicationScore: 0,
    kpiCreativityScore: 0,
    kpiQualityScore: 0,
    kpiTimelinessScore: 0,
    kpiResponsivenessScore: 0,
    kpiDocumentationScore: 0,
  } as T;
}

export function sanitizeTaskKpiResponses<T extends TaskKpiResponse>(tasks: T[]): T[] {
  return tasks.map(sanitizeTaskKpiResponse);
}
