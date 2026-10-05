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

  it("recognizes a task resolved to any of the staff member's multiple fields", () => {
    const multiFieldTask = { id: 4, departmentId: null, departmentIds: [5, 7], title: "Shared ministry task" };
    expect(canAdminReviewTask(multiFieldTask, [7])).toBe(true);
    expect(canAdminReviewTask(multiFieldTask, [3])).toBe(false);
  });

  it("allows the Admin who created a task to review it outside their assigned fields", () => {
    const createdByIrma = { ...communityTask, createdByAdminEmail: "irmadharmawirya@gmail.com" };
    expect(canAdminReviewTask(createdByIrma, [3, 4, 5], "irmadharmawirya@gmail.com")).toBe(true);
    expect(canAdminReviewTask(createdByIrma, [3, 4, 5], "other-admin@example.com")).toBe(false);
    expect(filterTasksForAdminScope([createdByIrma], [3, 4, 5], "irmadharmawirya@gmail.com")).toEqual([createdByIrma]);
  });

  it("never treats a menu wildcard as field-review access", () => {
    expect(canAdminReviewTask(communityTask, [])).toBe(false);
    expect(canAdminReviewTask(communityTask, [0])).toBe(false);
  });
});
