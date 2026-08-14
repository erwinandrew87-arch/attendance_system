import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";

describe("attendance router contract", () => {
  it("exposes the stored dataset and report history procedures", () => {
    const attendanceRouter = appRouter._def.record.attendance as Record<string, unknown>;
    const procedureNames = Object.keys(attendanceRouter);

    expect(procedureNames).toEqual(expect.arrayContaining([
      "processCSV",
      "getReports",
      "getUploadedFiles",
      "reprocessStoredCSV",
    ]));
  });
});
