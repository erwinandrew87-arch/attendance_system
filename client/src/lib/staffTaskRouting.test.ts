import { describe, expect, it } from "vitest";
import {
  getStaffTaskDepartmentOptions,
  getStaffTaskDepartmentValidationMessage,
  parseStaffTaskDepartmentId,
} from "./staffTaskRouting";

describe("staff task department routing", () => {
  it("keeps valid Bagian options for the Staff Portal selector", () => {
    expect(getStaffTaskDepartmentOptions([
      { id: 2, name: "Administrasi" },
      { id: 0, name: "Invalid" },
      { id: 3, name: "  Multimedia  " },
      { id: "4", name: "Not numeric" },
    ])).toEqual([
      { id: 2, name: "Administrasi" },
      { id: 3, name: "  Multimedia  " },
    ]);
  });

  it("normalizes a selected option value to the createTask departmentId", () => {
    expect(parseStaffTaskDepartmentId("3")).toBe(3);
    expect(parseStaffTaskDepartmentId("0")).toBeNull();
    expect(parseStaffTaskDepartmentId("")).toBeNull();
    expect(getStaffTaskDepartmentValidationMessage("3")).toBeNull();
    expect(getStaffTaskDepartmentValidationMessage("")).toBe("Pilih Bagian/Bidang tujuan review terlebih dahulu.");
  });
});
