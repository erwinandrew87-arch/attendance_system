import { describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({
  getDb: vi.fn(),
}));

import { appRouter } from "./routers";
import { getDb } from "./db";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
  const now = new Date();
  const user: AuthenticatedUser = {
    id: 1,
    openId: "owner-open-id",
    email: "erwin.andrew87@gmail.com",
    name: "Erwin Andrew",
    loginMethod: "google",
    role: "admin",
    createdAt: now,
    updatedAt: now,
    lastSignedIn: now,
  };

  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("attendance router contract", () => {
  it("exposes the stored dataset and report history procedures", () => {
    const attendanceRouter = appRouter._def.record.attendance as Record<string, unknown>;
    const procedureNames = Object.keys(attendanceRouter);

    expect(procedureNames).toEqual(expect.arrayContaining([
      "processCSV",
      "getReports",
      "getUploadedFiles",
      "reprocessStoredCSV",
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
  });

  it("exposes the complete Admin task management workspace procedures", () => {
    const tasksRouter = appRouter._def.record.tasks as Record<string, { _def?: { type?: string } }>;
    expect(Object.keys(tasksRouter)).toEqual(expect.arrayContaining([
      "listCategories",
      "addCategory",
      "updateCategory",
      "deleteCategory",
      "adminAssignTask",
      "createRecurringTask",
      "updateRecurringTask",
      "deleteRecurringTask",
      "calendarTasks",
    ]));
    expect(tasksRouter.createRecurringTask?._def?.type).toBe("mutation");
    expect(tasksRouter.calendarTasks?._def?.type).toBe("query");
  });

  it("accepts a recurring task assigned to a selected staff member", async () => {
    const insertedValues: unknown[] = [];
    const mockDb = {
      insert: vi.fn(() => ({
        values: vi.fn((values: unknown) => {
          insertedValues.push(values);
          return Promise.resolve();
        }),
      })),
    };
    vi.mocked(getDb).mockResolvedValue(mockDb as never);

    const result = await appRouter.createCaller(createAdminContext()).tasks.createRecurringTask({
      title: "Doa setia",
      description: "Doa bersama setiap Senin sore",
      categoryId: 7,
      priority: "Sedang",
      staffId: "3840001",
      staffName: "Florence",
      dayOfWeek: "senin",
      timeStr: "16:00",
    });

    expect(result.success).toBe(true);
    expect(insertedValues[0]).toMatchObject({ title: "Doa setia", staffId: "3840001", staffName: "Florence", dayOfWeek: "senin", timeStr: "16:00" });
  });

  it("assigns a one-time task to the selected staff member", async () => {
    const insertedValues: unknown[] = [];
    const mockDb = {
      insert: vi.fn(() => ({
        values: vi.fn((values: unknown) => {
          insertedValues.push(values);
          return Promise.resolve();
        }),
      })),
    };
    vi.mocked(getDb).mockResolvedValue(mockDb as never);

    const result = await appRouter.createCaller(createAdminContext()).tasks.adminAssignTask({
      title: "Persiapan ibadah Minggu",
      description: "Menyiapkan kebutuhan teknis ibadah.",
      categoryId: 7,
      dueDate: "2026-08-16 15:00",
      priority: "Tinggi",
      staffId: "3840001",
      staffName: "Florence",
    });

    expect(result.success).toBe(true);
    expect(insertedValues[0]).toMatchObject({
      title: "Persiapan ibadah Minggu",
      staffId: "3840001",
      staffName: "Florence",
      status: "Dalam Proses",
      isRecurring: 0,
    });
  });

  it("keeps staff and admin operations behind protected procedures", () => {
    const attendanceRouter = appRouter._def.record.attendance as Record<string, { _def?: { type?: string } }>;
    expect(attendanceRouter.getMyAttendance?._def?.type).toBe("query");
    expect(attendanceRouter.getAdminAnalytics?._def?.type).toBe("query");
    expect(attendanceRouter.requestLeave?._def?.type).toBe("mutation");
    expect(attendanceRouter.updateLeaveStatus?._def?.type).toBe("mutation");
  });

  it("rejects a duplicate access code before creating a placeholder user", async () => {
    const mockDb = {
      select: vi.fn(() => ({
        from: vi.fn().mockResolvedValue([{ id: 1, personName: "Staff Lama", accessCode: "EMP-TAKEN" }]),
      })),
      insert: vi.fn(),
    };
    vi.mocked(getDb).mockResolvedValue(mockDb as never);

    const caller = appRouter.createCaller(createAdminContext());

    await expect(caller.attendance.addStaff({
      personName: "Karyawan Baru",
      divisi: "Operasional",
      jabatan: "Staff",
      accessCode: " emp-taken ",
      canManageRoomBooking: false,
      canManageInventory: false,
      status: "Aktif",
      annualLeaveBalance: 12,
    })).rejects.toThrow("Kode akses EMP-TAKEN sudah digunakan oleh Staff Lama");
    expect(mockDb.insert).not.toHaveBeenCalled();
  });

  it("creates the profile from submitted staff details instead of the admin identity", async () => {
    const insertedValues: unknown[] = [];
    const mockDb = {
      select: vi.fn(() => ({ from: vi.fn().mockResolvedValue([]) })),
      insert: vi.fn(() => ({
        values: vi.fn((values: unknown) => {
          insertedValues.push(values);
          return Promise.resolve([{ insertId: 42 }]);
        }),
      })),
    };
    vi.mocked(getDb).mockResolvedValue(mockDb as never);

    const result = await appRouter.createCaller(createAdminContext()).attendance.addStaff({
      personName: "Budi Santoso",
      divisi: "Multimedia",
      jabatan: "Staff",
      accessCode: " emp-budi01 ",
      canManageRoomBooking: true,
      canManageInventory: false,
      status: "Aktif",
      annualLeaveBalance: 12,
    });

    expect(result.success).toBe(true);
    expect(insertedValues[0]).toMatchObject({ name: "Budi Santoso", email: "emp-budi01@attendance.internal", role: "user" });
    expect(insertedValues[1]).toMatchObject({ personName: "Budi Santoso", accessCode: "EMP-BUDI01", divisi: "Multimedia", jabatan: "Staff" });
    expect(insertedValues[1]).not.toMatchObject({ personName: "Erwin Andrew", accessCode: "EMP-0SZMI5" });
  });

  it("creates a root task category with nullable hierarchy fields", async () => {
    const insertedValues: unknown[] = [];
    const mockDb = {
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          where: vi.fn(() => ({ limit: vi.fn().mockResolvedValue([]) })),
        })),
      })),
      insert: vi.fn(() => ({
        values: vi.fn((values: unknown) => {
          insertedValues.push(values);
          return Promise.resolve();
        }),
      })),
    };
    vi.mocked(getDb).mockResolvedValue(mockDb as never);

    const result = await appRouter.createCaller(createAdminContext()).tasks.addCategory({
      categoryName: "Communication & Administration",
    });

    expect(result.success).toBe(true);
    expect(insertedValues[0]).toEqual({
      categoryName: "Communication & Administration",
      parentId: null,
      subCategoryName: null,
    });
  });
});
