import { describe, expect, it } from "vitest";
import {
  buildRoomBookingDeleteConfirmation,
  buildRoomBookingDeleteSuccessMessage,
  canDeleteRoomBooking,
  roomBookingDeleteDeniedMessage,
} from "./roomBookingMutationPolicy";

describe("room booking deletion policy", () => {
  it("allows only the owner/admin role to delete a room booking", () => {
    expect(canDeleteRoomBooking({ role: "admin" })).toBe(true);
    expect(canDeleteRoomBooking({ role: "user" })).toBe(false);
    expect(canDeleteRoomBooking(undefined)).toBe(false);
  });

  it("provides clear owner-only deletion messages", () => {
    expect(roomBookingDeleteDeniedMessage()).toContain("owner/admin");
    expect(buildRoomBookingDeleteConfirmation("ROOM-2026-TEST01", "Staff Demo")).toContain("ROOM-2026-TEST01");
    expect(buildRoomBookingDeleteConfirmation("ROOM-2026-TEST01", "Staff Demo")).toContain("Staff Demo");
    expect(buildRoomBookingDeleteSuccessMessage()).toContain("berhasil dihapus");
  });
});
