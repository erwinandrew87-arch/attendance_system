import { describe, expect, it } from "vitest";
import { formatDepartmentOption, getDepartmentName } from "./departmentDisplay";

describe("department display helpers", () => {
  const departments = [{ id: 1, name: "Administrasi" }, { id: 2, name: "Multimedia" }];

  it("resolves the Bagian name for an assigned staff member", () => {
    expect(getDepartmentName({ departmentId: 2 }, departments)).toBe("Multimedia");
    expect(formatDepartmentOption({ departmentId: 2 }, "Florence", departments)).toBe("Florence · Multimedia");
  });

  it("shows a clear fallback when a staff member has no Bagian", () => {
    expect(getDepartmentName({ departmentId: null }, departments)).toBe("Belum ditentukan");
    expect(formatDepartmentOption({ departmentId: null }, "Erwin", departments, "IT & Support")).toBe("Erwin (IT & Support)");
    expect(formatDepartmentOption({}, "Staff Baru", departments)).toBe("Staff Baru");
  });
});
