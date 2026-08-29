import { describe, expect, it } from "vitest";
import { canAdminReviewTask, filterTasksForAdminScope } from "./taskReviewAccess";

describe("task review department isolation", () => {
  const communityTask = { id: 1, departmentId: 7, title: "Community event" };
  const operationsTask = { id: 2, departmentId: 3, title: "Operations" };
  const unassignedTask = { id: 3, departmentId: null, title: "Unassigned" };

  it("hides Community tasks from an admin with no assigned fields", () => {
    expect(canAdminReviewTask(communityTask, [])).toBe(false);
    expect(filterTasksForAdminScope([communityTask, operationsTask], [])).toEqual([]);
  });

  it("shows only tasks matching one of a multi-field admin's assignments", () => {
    expect(filterTasksForAdminScope([communityTask, operationsTask, unassignedTask], [3, 7])).toEqual([
      communityTask,
      operationsTask,
    ]);
  });

  it("allows the owner scope to see every task, including unassigned tasks", () => {
    expect(filterTasksForAdminScope([communityTask, operationsTask, unassignedTask], null)).toEqual([
      communityTask,
      operationsTask,
      unassignedTask,
    ]);
  });

  it("does not authorize a task without a field for a scoped admin", () => {
    expect(canAdminReviewTask(unassignedTask, [7])).toBe(false);
    expect(canAdminReviewTask(communityTask, [3])).toBe(false);
  });
});
