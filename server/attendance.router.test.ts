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
      "deleteAttendanceDataset",
      "staffLogin",
      "getMyAttendance",
      "getLeaveRequests",
      "requestLeave",
      "updateLeaveStatus",
      "listStaffProfiles",
      "addStaff",
      "updateStaffDetails",
      "setAnnualLeaveBalance",
      "getAdminAnalytics",
    ]));
  });

  it("exposes Admin task review procedures", () => {
    const tasksRouter = appRouter._def.record.tasks as Record<string, { _def?: { type?: string } }>;
    expect(tasksRouter.reviewAndCompleteTask?._def?.type).toBe("mutation");
    expect(tasksRouter.setTaskDelayed?._def?.type).toBe("mutation");
    expect(tasksRouter.submitTaskProof?._def?.type).toBe("mutation");
    expect(tasksRouter.updateChecklistItem?._def?.type).toBe("mutation");
    expect(tasksRouter.deleteTask?._def?.type).toBe("mutation");
  });

  it("keeps staff and admin operations behind protected procedures", () => {
    const attendanceRouter = appRouter._def.record.attendance as Record<string, { _def?: { type?: string } }>;
    expect(attendanceRouter.getMyAttendance?._def?.type).toBe("query");
    expect(attendanceRouter.getAdminAnalytics?._def?.type).toBe("query");
    expect(attendanceRouter.requestLeave?._def?.type).toBe("mutation");
    expect(attendanceRouter.updateLeaveStatus?._def?.type).toBe("mutation");
  });

  it("exposes roomBooking procedures for public booking and admin management", () => {
    const roomBookingRouter = appRouter._def.record.roomBooking as Record<string, { _def?: { type?: string } }>;
    expect(roomBookingRouter.listCatalogs?._def?.type).toBe("query");
    expect(roomBookingRouter.createCatalog?._def?.type).toBe("mutation");
    expect(roomBookingRouter.updateCatalog?._def?.type).toBe("mutation");
    expect(roomBookingRouter.deleteCatalog?._def?.type).toBe("mutation");
    expect(roomBookingRouter.createBooking?._def?.type).toBe("mutation");
    expect(roomBookingRouter.getByCode?._def?.type).toBe("query");
    expect(roomBookingRouter.listBookings?._def?.type).toBe("query");
    expect(roomBookingRouter.updateBookingStatus?._def?.type).toBe("mutation");
  });
});
