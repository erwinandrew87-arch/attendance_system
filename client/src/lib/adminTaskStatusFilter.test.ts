import { describe, expect, it } from "vitest";
import { matchesAdminTaskStatusFilter } from "./adminTaskStatusFilter";

describe("admin task status filter", () => {
  it("groups not-started and in-progress tasks under Dalam Proses", () => {
    expect(matchesAdminTaskStatusFilter({ status: "Belum Mulai" }, "Dalam Proses")).toBe(true);
    expect(matchesAdminTaskStatusFilter({ status: "Sedang Dikerjakan" }, "Dalam Proses")).toBe(true);
    expect(matchesAdminTaskStatusFilter({ status: "Dalam Proses" }, "Dalam Proses")).toBe(true);
    expect(matchesAdminTaskStatusFilter({ status: "Draft" }, "Dalam Proses")).toBe(true);
    expect(matchesAdminTaskStatusFilter({ status: "Submit Done" }, "Dalam Proses")).toBe(false);
    expect(matchesAdminTaskStatusFilter({ status: "Selesai" }, "Dalam Proses")).toBe(false);
  });

  it("includes delayed flag in the Tertunda view", () => {
    expect(matchesAdminTaskStatusFilter({ status: "Sedang Dikerjakan", isDelayedForOther: 1 }, "Tertunda")).toBe(true);
    expect(matchesAdminTaskStatusFilter({ status: "Sedang Dikerjakan", isDelayedForOther: 0 }, "Tertunda")).toBe(false);
  });

  it("recognizes an overdue active task in the Terlambat view", () => {
    expect(matchesAdminTaskStatusFilter({ status: "Sedang Dikerjakan", dueDate: "2020-01-01" }, "Terlambat")).toBe(true);
    expect(matchesAdminTaskStatusFilter({ status: "Tertunda", dueDate: "2020-01-01" }, "Terlambat")).toBe(false);
  });
});
