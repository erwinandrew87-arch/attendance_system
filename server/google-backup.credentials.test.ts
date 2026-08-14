import { describe, expect, it } from "vitest";
import { google } from "googleapis";
import { parseServiceAccountCredentials, snapshotToRows } from "./googleBackup";

describe("Google backup credentials", () => {
  it("serializes snapshot tables into readable sheet rows", () => {
    const rows = snapshotToRows({
      generatedAt: "2026-08-14T00:00:00.000Z",
      generatedBy: "owner@example.com",
      tables: { staff_profiles: [{ id: 1, personName: "Erwin", joinedAt: new Date("2026-01-01T00:00:00.000Z") }] },
    });
    expect(rows[0]).toEqual(["PURI INTERGEN CHURCH — BACKUP DATA"]);
    expect(rows.some((row) => row.includes("TABLE: staff_profiles"))).toBe(true);
    expect(rows.some((row) => row.includes("Erwin"))).toBe(true);
  });

  it("can obtain a Drive metadata token from the configured service account", async () => {
    const rawCredentials = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    expect(rawCredentials, "GOOGLE_SERVICE_ACCOUNT_JSON must be configured").toBeTruthy();

    const credentials = parseServiceAccountCredentials(rawCredentials as string);
    expect(credentials.client_email).toMatch(/@/);
    expect(credentials.private_key).toContain("BEGIN PRIVATE KEY");
    expect(credentials.project_id).toBeTruthy();

    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ["https://www.googleapis.com/auth/drive.metadata.readonly"],
    });
    const token = await auth.getAccessToken();
    expect(token).toBeTruthy();
  }, 30_000);
});
