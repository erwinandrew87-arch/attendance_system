import { describe, expect, it } from "vitest";
import { filterRealStaffRecords, isDemoStaffRecord, isDemoTask } from "./staffDirectory";

describe("staff directory filtering", () => {
  it("recognizes the known Staff Demo record by name or access code", () => {
    expect(isDemoStaffRecord({ personName: "Staff Demo", accessCode: "EMP-4N0W3N" })).toBe(true);
    expect(isDemoStaffRecord({ name: "Staff Demo" })).toBe(true);
    expect(isDemoStaffRecord({ personName: "Staff Demonstrator", accessCode: "EMP-REAL" })).toBe(false);
  });

  it("keeps real staff records and removes only the demo record", () => {
    const records = [
      { personName: "Staff Demo", accessCode: "EMP-4N0W3N" },
      { personName: "Erwin Andrew", accessCode: "EMP-ERWIN" },
      { personName: "Florence Mareta", accessCode: "EMP-FLORENCE" },
    ];
    expect(filterRealStaffRecords(records).map((record) => record.personName)).toEqual([
      "Erwin Andrew",
      "Florence Mareta",
    ]);
  });

  it("recognizes demo tasks without requiring deletion from storage", () => {
    expect(isDemoTask({ staffName: "Staff Demo", staffId: "EMP-4N0W3N" })).toBe(true);
    expect(isDemoTask({ staffName: "Erwin Andrew", staffId: "EMP-ERWIN" })).toBe(false);
  });
});
