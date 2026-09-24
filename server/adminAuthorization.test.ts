import { describe, expect, it } from "vitest";
import { hasOwnerLikeAdminScope } from "./adminAuthorization";

describe("admin authorization", () => {
  it("grants Owner-like scope to Super Admin without granting it to a regular admin", () => {
    expect(hasOwnerLikeAdminScope(false, true)).toBe(true);
    expect(hasOwnerLikeAdminScope(true, false)).toBe(true);
    expect(hasOwnerLikeAdminScope(false, false)).toBe(false);
  });
});
