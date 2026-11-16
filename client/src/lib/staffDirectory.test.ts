import { describe, expect, it } from "vitest";
import { dedupeStaffProfiles, filterRealStaffRecords, getOfficialStaffNameForTask, isDemoStaffRecord, isDemoTask, taskMatchesOfficialStaff } from "./staffDirectory";

describe("staff directory filtering", () => {
  it("recognizes the known Staff Demo record by name or access code", () => {
    expect(isDemoStaffRecord({ personName: "Staff Demo", accessCode: "EMP-4N0W3N" })).toBe(true);
    expect(isDemoStaffRecord({ name: "Staff Demo" })).toBe(true);
    expect(isDemoStaffRecord({ personName: "Staff Demonstrator", accessCode: "EMP-REAL" })).toBe(false);
    expect(isDemoStaffRecord({ personName: "Staff Demo EMP-TV02IS" })).toBe(true);
    expect(isDemoStaffRecord({ personName: "Staff Demo (EMP-TV02IS)" })).toBe(true);
    expect(isDemoStaffRecord({ personName: "Owen", accessCode: "EMP-4NOW3N" })).toBe(false);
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

  it("maps a legacy Staff Demo task to Owen when the access code belongs to Owen", () => {
    const staffProfiles = [
      { personName: "Owen", accessCode: "EMP-4NOW3N", id: 12 },
      { personName: "Erwin", accessCode: "EMP-ERWIN", id: 13 },
    ];
    const task = { staffName: "Staff Demo", staffId: "EMP-4NOW3N" };
    expect(getOfficialStaffNameForTask(task, staffProfiles)).toBe("Owen");
    expect(taskMatchesOfficialStaff(task, "Owen", staffProfiles)).toBe(true);
    expect(taskMatchesOfficialStaff(task, "Staff Demo", staffProfiles)).toBe(false);
  });

  it("keeps a legacy task with Owen's former demo code visible under Owen", () => {
    const staffProfiles = [{ personName: "Owen", accessCode: "EMP-4NOW3N", id: 12 }];
    expect(filterRealStaffRecords([{ personName: "Owen", accessCode: "EMP-4NOW3N" }])).toHaveLength(1);
    expect(taskMatchesOfficialStaff({ staffName: "Owen", staffId: "EMP-4NOW3N" }, "Owen", staffProfiles)).toBe(true);
  });

  it("removes duplicate staff names from chat recipient options", () => {
    const profiles = dedupeStaffProfiles([
      { id: 1, userId: 101, personName: "Owen", divisi: "Operation" },
      { id: 2, userId: 102, personName: " Owen ", divisi: "Operasional" },
      { id: 3, userId: 103, personName: "Erwin", divisi: "Operation" },
    ]);
    expect(profiles.map((profile) => profile.personName)).toEqual(["Owen", "Erwin"]);
  });
});
