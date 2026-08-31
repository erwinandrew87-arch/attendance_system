import { describe, expect, it } from "vitest";
import {
  buildAdminTaskUpdate,
  buildStaffTaskUpdate,
  canDeleteTask,
  canReturnTaskForRevision,
  STAFF_TASK_EDITABLE_FIELDS,
} from "./taskMutationPolicy";

describe("task mutation policy", () => {
  it("keeps staff editing limited to title and description", () => {
    expect(STAFF_TASK_EDITABLE_FIELDS).toEqual(["title", "description"]);
    expect(buildStaffTaskUpdate({
      title: "  Updated task  ",
      description: "  Staff note  ",
      dueDate: "2030-12-31",
      priority: "Darurat",
    })).toEqual({ title: "Updated task", description: "Staff note" });
  });

  it("allows task deletion only for admins", () => {
    expect(canDeleteTask("admin")).toBe(true);
    expect(canDeleteTask("user")).toBe(false);
    expect(canDeleteTask(undefined)).toBe(false);
  });

  it("locks a returned task until staff starts a new review cycle", () => {
    expect(canReturnTaskForRevision({ status: "Submit Done", revisionCount: 0 })).toBe(true);
    expect(canReturnTaskForRevision({ status: "Sedang Dikerjakan", revisionCount: 1 })).toBe(false);
    expect(canReturnTaskForRevision({ status: "Selesai", revisionCount: 0 })).toBe(false);
    expect(canReturnTaskForRevision({ status: "Sedang Dikerjakan", revisionCount: 0 })).toBe(true);
  });

  it("keeps deadline and priority available in the admin update policy", () => {
    expect(buildAdminTaskUpdate({
      title: "Task",
      description: "Notes",
      dueDate: "2030-12-31",
      priority: "Tinggi",
      adminReviewNotes: "Reviewed",
    })).toEqual({
      title: "Task",
      description: "Notes",
      dueDate: "2030-12-31",
      priority: "Tinggi",
      adminReviewNotes: "Reviewed",
    });
  });
});
