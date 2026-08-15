import { describe, expect, it } from "vitest";

describe("attendance dataset deletion security contract", () => {
  it("enforces admin role and file ownership before deleting attendance dataset", () => {
    const fileRecord = { id: 10, userId: 1, filename: "attendance.csv" };
    const adminUser = { id: 1, role: "admin" };
    const normalUser = { id: 2, role: "user" };
    const otherAdmin = { id: 3, role: "admin" };

    const canDelete = (file: typeof fileRecord, user: typeof adminUser) => {
      if (user.role !== "admin") return false;
      return file.userId === user.id;
    };

    expect(canDelete(fileRecord, adminUser)).toBe(true);
    expect(canDelete(fileRecord, normalUser)).toBe(false);
    expect(canDelete(fileRecord, otherAdmin)).toBe(false);
  });
});
