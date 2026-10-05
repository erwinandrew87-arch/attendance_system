export type TaskDepartmentScoped = {
  departmentId?: number | null;
  departmentIds?: number[] | null;
  createdByAdminEmail?: string | null;
};

/**
 * Owner scope is represented by null. A non-owner admin receives an explicit
 * list of allowed field IDs; an empty list therefore means no review access.
 */
export function canAdminReviewTask(
  task: TaskDepartmentScoped,
  allowedDepartmentIds: number[] | null,
  adminEmail?: string | null,
): boolean {
  if (allowedDepartmentIds === null) return true;
  if (adminEmail && task.createdByAdminEmail && adminEmail.trim().toLowerCase() === task.createdByAdminEmail.trim().toLowerCase()) return true;
  const taskDepartmentIds = Array.isArray(task.departmentIds)
    ? task.departmentIds.map(Number).filter((id) => Number.isInteger(id) && id > 0)
    : [];
  const singleDepartmentId = Number(task.departmentId);
  if (Number.isInteger(singleDepartmentId) && singleDepartmentId > 0) taskDepartmentIds.push(singleDepartmentId);
  return taskDepartmentIds.some((id) => allowedDepartmentIds.includes(id));
}

export function filterTasksForAdminScope<T extends TaskDepartmentScoped>(
  tasks: T[],
  allowedDepartmentIds: number[] | null,
  adminEmail?: string | null,
): T[] {
  if (allowedDepartmentIds === null) return tasks;
  return tasks.filter((task) => canAdminReviewTask(task, allowedDepartmentIds, adminEmail));
}
