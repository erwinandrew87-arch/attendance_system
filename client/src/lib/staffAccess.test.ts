import { describe, expect, it } from "vitest";
import { isStaffPortalRoute, isStaffSessionUser } from "./staffAccess";

describe("staff access helpers", () => {
  it("accepts both production and legacy Staff portal routes", () => {
    expect(isStaffPortalRoute("/staff")).toBe(true);
    expect(isStaffPortalRoute("/mockup/staff")).toBe(true);
    expect(isStaffPortalRoute("/admin")).toBe(false);
  });

  it("only treats user-role sessions as Staff sessions", () => {
    expect(isStaffSessionUser({ role: "user" })).toBe(true);
    expect(isStaffSessionUser({ role: "admin" })).toBe(false);
    expect(isStaffSessionUser(undefined)).toBe(false);
  });
});
