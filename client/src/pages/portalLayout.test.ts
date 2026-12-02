import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Layout contract tests avoid mounting authenticated pages or contacting real APIs.
// Actual CSS sizing, date selection and dialog interactions are also covered by
// the isolated Playwright fixture regression in sidebar-audits.
const portalSources = [
  { name: "Staff", file: "StaffPortalMockup.tsx", breakpoint: "xl" },
  { name: "Admin", file: "AdminPortalMockup.tsx", breakpoint: "lg" },
] as const;

for (const portal of portalSources) {
  describe(`${portal.name} portal layout`, () => {
    const source = readFileSync(new URL(`./${portal.file}`, import.meta.url), "utf8");
    const sidebar = source.match(/<aside\b[^>]+>/)?.[0] ?? "";
    const content = source.slice(source.indexOf("</aside>")).match(/<main\b[^>]+>/)?.[0] ?? "";

    it("keeps the existing sidebar width and prevents flex shrinking", () => {
      expect(sidebar).toContain("w-72");
      expect(sidebar).toContain("shrink-0");
      expect(sidebar).toContain(`${portal.breakpoint}:sticky`);
    });

    it("allows main content to shrink so wide tables scroll locally", () => {
      expect(content).toContain("flex-1");
      expect(content).toContain("min-w-0");
    });

    it("retains the existing mobile drawer and desktop breakpoint", () => {
      expect(sidebar).toContain("fixed");
      expect(sidebar).toContain("overflow-y-auto");
      expect(sidebar).toContain(`${portal.breakpoint}:translate-x-0`);
      expect(sidebar).toContain('mobileMenuOpen ? "translate-x-0" : "-translate-x-full"');
    });
  });
}
