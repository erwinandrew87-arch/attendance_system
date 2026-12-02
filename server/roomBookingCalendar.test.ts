import { afterEach, describe, expect, it, vi } from "vitest";
import { MySqlDialect } from "drizzle-orm/mysql-core";
import { appRouter } from "./routers";
import * as database from "./db";
import { bookingRooms, roomBookings } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";

const ctx = (authenticated: boolean): TrpcContext => ({
  user: authenticated ? { id: 23, openId: "qa-staff", name: "Staff QA", email: "qa@example.invalid", role: "user", loginMethod: null, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() } : null,
  req: { headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"],
});
afterEach(() => vi.restoreAllMocks());

describe("approved room calendar read projection", () => {
  it("returns code, event details and status while excluding applicant contact and internal fields", async () => {
    const source = { id: 3, bookingCode: "PIC-3", eventTitle: "Rapat", eventDetails: "Mikrofon", eventPurpose: "Legacy", eventDate: "2026-12-02", startTime: "09:00", endTime: "11:00", status: "Disetujui", applicantPhone: "private", telegramId: "private", adminNotes: "internal" };
    const rooms = [{ roomId: 7, roomName: "Main Hall", branch: "Puri" }, { roomId: 8, roomName: "Lounge", branch: "HOB" }];
    let filterParams: unknown[] = [];
    const select = vi.fn((fields: Record<string, unknown>) => ({
      from: (table: unknown) => ({ where: (predicate: any) => {
        const project = (row: Record<string, unknown>) => Object.fromEntries(Object.keys(fields).map(key => [key, row[key]]));
        if (table === roomBookings) {
          filterParams = new MySqlDialect().sqlToQuery(predicate).params;
          return { orderBy: () => Promise.resolve([project(source)]) };
        }
        expect(table).toBe(bookingRooms);
        return Promise.resolve(rooms.map(project));
      } }),
    }));
    vi.spyOn(database, "getDb").mockResolvedValue({ select } as any);
    const result = await appRouter.createCaller(ctx(true)).roomBooking.listApprovedBookingsForCalendar({ startDate: "2026-12-01", endDate: "2026-12-31" });
    expect(result).toEqual([{ id: 3, bookingCode: "PIC-3", status: "Disetujui", eventTitle: "Rapat", eventDetails: "Mikrofon", eventPurpose: "Legacy", eventDate: "2026-12-02", startTime: "09:00", endTime: "11:00", rooms }]);
    expect(filterParams).toEqual(["Disetujui", "2026-12-01", "2026-12-31"]);
    expect(result[0]).not.toHaveProperty("applicantPhone");
    expect(result[0]).not.toHaveProperty("telegramId");
    expect(result[0]).not.toHaveProperty("adminNotes");
  });

  it("rejects anonymous callers before selecting calendar data", async () => {
    const getDb = vi.spyOn(database, "getDb");
    await expect(appRouter.createCaller(ctx(false)).roomBooking.listApprovedBookingsForCalendar({ startDate: "2026-12-01", endDate: "2026-12-31" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(getDb).not.toHaveBeenCalled();
  });

  it("blocks deletion by a non-Owner Admin before any database operation", async () => {
    const admin = ctx(true);
    admin.user = { ...admin.user!, role: "admin", email: "non-owner@example.invalid" };
    const getDb = vi.spyOn(database, "getDb");
    await expect(appRouter.createCaller(admin).roomBooking.deleteBooking({ bookingId: 3 })).rejects.toThrow("Hanya owner");
    expect(getDb).not.toHaveBeenCalled();
  });
});
