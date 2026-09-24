import { describe, expect, it } from "vitest";
import { getTodayDateInputValue } from "./dateDefaults";

describe("date input defaults", () => {
  it("uses the Asia/Jakarta calendar date", () => {
    expect(getTodayDateInputValue(new Date("2026-08-31T17:00:00.000Z"))).toBe("2026-09-01");
    expect(getTodayDateInputValue(new Date("2026-09-01T02:00:00.000Z"))).toBe("2026-09-01");
  });
});
