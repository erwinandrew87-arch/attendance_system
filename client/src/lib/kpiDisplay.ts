export type AdminKpiTask = {
  status?: string | null;
  kpiScore?: string | null;
  kpiQualityScore?: number | string | null;
  kpiResponsivenessScore?: number | string | null;
  completedAt?: string | Date | null;
};

/**
 * A task contributes to the Admin KPI summary only after the admin review
 * mutation writes the final status and weighted score.
 */
export function isAdminReviewedTask(task: AdminKpiTask): boolean {
  if (task.status !== "Selesai" || task.completedAt == null) return false;
  if (typeof task.kpiScore !== "string") return false;
  const match = task.kpiScore.trim().match(/^([0-5](?:\.\d+)?)\/5$/);
  return match != null && Number(match[1]) >= 0 && Number(match[1]) <= 5;
}

export function formatKpiScore(value: number | string | null | undefined, decimals = 1): string {
  const numeric = typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  if (!Number.isFinite(numeric)) return "—";
  const rounded = Math.round((numeric + Number.EPSILON) * 10 ** decimals) / 10 ** decimals;
  return rounded.toLocaleString("id-ID", { minimumFractionDigits: rounded % 1 === 0 ? 0 : Math.min(decimals, 1), maximumFractionDigits: decimals });
}

export function reviewedMetricPercent(tasks: AdminKpiTask[], field: "kpiQualityScore" | "kpiResponsivenessScore"): number | null {
  const reviewed = tasks.filter(isAdminReviewedTask);
  const scores = reviewed
    .map((task) => Number(task[field]))
    .filter((score) => Number.isFinite(score) && score >= 0 && score <= 5);
  if (!scores.length) return null;
  return Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) / 5 * 100);
}
