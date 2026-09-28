import { describe, expect, it } from "vitest";
import { getStaffTaskStatusLabel, matchesStaffTaskStatusFilter } from "./staffTaskStatusFilter";

describe("staff task status filter", () => {
  it("keeps finalized tasks out of the default active view", () => {
    expect(matchesStaffTaskStatusFilter("Belum Mulai", "Aktif")).toBe(true);
    expect(matchesStaffTaskStatusFilter("Submit Done", "Aktif")).toBe(true);
    expect(matchesStaffTaskStatusFilter("Selesai", "Aktif")).toBe(false);
  });

  it("maps review and other statuses to the correct filters", () => {
    expect(matchesStaffTaskStatusFilter("Submit Done", "Submit Done")).toBe(true);
    expect(matchesStaffTaskStatusFilter("Tertunda", "Semua")).toBe(true);
    expect(matchesStaffTaskStatusFilter("Dibatalkan", "Lainnya")).toBe(true);
  });

  it("uses a clear label for staff-facing submission status", () => {
    expect(getStaffTaskStatusLabel("Submit Done")).toBe("Menunggu Review");
    expect(getStaffTaskStatusLabel("Dibatalkan")).toBe("Dibatalkan");
  });
});
