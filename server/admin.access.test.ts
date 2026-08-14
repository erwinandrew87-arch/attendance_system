import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Admin portal access guard", () => {
  it("does not expose the demo Nadia account and requires an admin role", () => {
    const source = readFileSync(
      resolve(process.cwd(), "client/src/pages/AdminPortalMockup.tsx"),
      "utf8",
    );

    expect(source).toContain('if (user.role !== "admin")');
    expect(source).toContain("Login Admin diperlukan");
    expect(source).toContain("Admin Whitelist");
    expect(source).not.toContain("Nadia Hartono");
  });
});
