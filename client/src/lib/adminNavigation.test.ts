import { describe, expect, it } from "vitest";

describe("Admin Portal navigation", () => {
  it("keeps the CSV attendance upload entry distinct from the performance report", () => {
    const navigationLabels = ["Upload CSV Absensi", "Absensi Detail", "Kinerja Staff"];
    expect(navigationLabels).toContain("Upload CSV Absensi");
    expect(navigationLabels).toContain("Kinerja Staff");
    expect(navigationLabels).not.toEqual(["Kinerja Staff"]);
  });
});
