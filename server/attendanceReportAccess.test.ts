import { describe, expect, it } from "vitest";
import {
  buildAttendanceReportAuthError,
  buildAttendanceReportDeleteError,
  buildAttendanceReportDeleteSuccess,
  canDeleteAttendanceReport,
  isAttendanceReportDeleteResult,
} from "./attendanceReportAccess";

describe("attendance report deletion access", () => {
  it("allows deletion only when the report belongs to the current user", () => {
    expect(canDeleteAttendanceReport({ userId: 17 }, 17)).toBe(true);
    expect(canDeleteAttendanceReport({ userId: 17 }, 18)).toBe(false);
  });

  it("keeps the deletion contract explicit", () => {
    const result = buildAttendanceReportDeleteSuccess(42);

    expect(result).toEqual({ success: true, reportId: 42 });
    expect(isAttendanceReportDeleteResult(result)).toBe(true);
    expect(isAttendanceReportDeleteResult({ success: true, reportId: "42" })).toBe(false);
    expect(buildAttendanceReportAuthError()).toContain("Autentikasi");
    expect(buildAttendanceReportDeleteError()).toContain("Laporan tidak ditemukan");
  });
});
