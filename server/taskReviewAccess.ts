export type TaskDepartmentScoped = {
  departmentId?: number | null;
};

/**
 * Owner scope is represented by null. A non-owner admin receives an explicit
 * list of allowed field IDs; an empty list therefore means no review access.
 */
export function canAdminReviewTask(
  task: TaskDepartmentScoped,
  allowedDepartmentIds: number[] | null,
): boolean {
  if (allowedDepartmentIds === null) return true;
  const taskDepartmentId = Number(task.departmentId);
  return taskDepartmentId > 0 && allowedDepartmentIds.includes(taskDepartmentId);
}

export function filterTasksForAdminScope<T extends TaskDepartmentScoped>(
  tasks: T[],
  allowedDepartmentIds: number[] | null,
): T[] {
  if (allowedDepartmentIds === null) return tasks;
  return tasks.filter((task) => canAdminReviewTask(task, allowedDepartmentIds));
}
