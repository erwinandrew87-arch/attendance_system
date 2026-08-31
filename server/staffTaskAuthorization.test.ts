import { describe, expect, it } from "vitest";
import { isTaskAssignedToStaff } from "./taskAuthorization";

describe("task staff authorization", () => {
  const erwin = { id: 4110015, openId: "staff_1786723220876_aai3n", name: "Erwin", role: "user" };
  const erwinProfile = {
    id: 21,
    userId: 4110015,
    personId: "EMP-ERWIN",
    personName: "Erwin Andrew",
    accessCode: "EMP-ERWIN",
  };

  it("allows Erwin when the task stores the authenticated user id", () => {
    expect(isTaskAssignedToStaff({ staffId: "4110015", staffName: "Erwin" }, erwin, erwinProfile)).toBe(true);
  });

  it("allows legacy imported assignments through the mapped staff name", () => {
    expect(isTaskAssignedToStaff({ staffId: "legacy-row-7", staffName: "Erwin Andrew" }, erwin, erwinProfile)).toBe(true);
  });

  it("allows stable profile identifiers used by imported/admin-created tasks", () => {
    expect(isTaskAssignedToStaff({ staffId: "EMP-ERWIN", staffName: "Erwin Andrew" }, erwin, erwinProfile)).toBe(true);
    expect(isTaskAssignedToStaff({ staffId: "staff_1786723220876_aai3n", staffName: "Erwin" }, erwin, erwinProfile)).toBe(true);
    expect(isTaskAssignedToStaff({ staffId: "21", staffName: "Erwin Andrew" }, erwin, erwinProfile)).toBe(true);
  });

  it("denies a task assigned to another staff member", () => {
    expect(isTaskAssignedToStaff(
      { staffId: "4110042", staffName: "Zakaria Immanuel" },
      erwin,
      erwinProfile,
    )).toBe(false);
  });
});
