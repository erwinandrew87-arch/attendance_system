import { describe, expect, it } from "vitest";
import { getStaffOperationalItems, hasStaffRoomBookingAccess } from "./staffRoomBookingAccess";

describe("staff room booking access", () => {
  it("accepts only an explicit true permission", () => {
    expect(hasStaffRoomBookingAccess({ canManageRoomBooking: true })).toBe(true);
    expect(hasStaffRoomBookingAccess({ canManageRoomBooking: false })).toBe(false);
    expect(hasStaffRoomBookingAccess(undefined)).toBe(false);
  });

  it("adds the booking menu only for authorized staff", () => {
    expect(getStaffOperationalItems(true)).toContain("Pemesanan Ruangan");
    expect(getStaffOperationalItems(false)).not.toContain("Pemesanan Ruangan");
  });
});
