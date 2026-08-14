import { describe, expect, it } from "vitest";

describe("Owner configuration", () => {
  it("uses the configured Owner email without exposing a default account", () => {
    expect(process.env.OWNER_EMAIL).toBe("erwin.andrew87@gmail.com");
  });
});
