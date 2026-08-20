export type AdminKpiTask = {
  status?: string | null;
  kpiScore?: string | null;
  kpiQualityScore?: number | string | null;
  kpiResponsivenessScore?: number | string | null;
};

/**
 * A task contributes to the Admin KPI summary only after the admin review
 * mutation writes the final status and weighted score.
 */
export function isAdminReviewedTask(task: AdminKpiTask): boolean {
  return task.status === "Selesai" && typeof task.kpiScore === "string" && task.kpiScore.trim().length > 0;
}

export function reviewedMetricPercent(tasks: AdminKpiTask[], field: "kpiQualityScore" | "kpiResponsivenessScore"): number | null {
  const reviewed = tasks.filter(isAdminReviewedTask);
  const scores = reviewed
    .map((task) => Number(task[field]))
    .filter((score) => Number.isFinite(score) && score >= 0 && score <= 5);
  if (!scores.length) return null;
  return Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) / 5 * 100);
}
