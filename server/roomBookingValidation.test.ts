import { describe, expect, it } from "vitest";
import { hasRoomBookingTimeOverlap, uniqueRoomIds, validateRoomBookingWindow } from "./roomBookingValidation";

describe("room booking validation", () => {
  it("removes duplicate and invalid room IDs", () => {
    expect(uniqueRoomIds([4, 4, 7, 0, -1, 7])).toEqual([4, 7]);
  });

  it("rejects a non-positive booking interval", () => {
    expect(() => validateRoomBookingWindow({ eventDate: "2026-09-14", startTime: "19:00", endTime: "19:00", roomIds: [4] })).toThrow("Jam mulai");
    expect(() => validateRoomBookingWindow({ eventDate: "2026-09-14", startTime: "20:00", endTime: "19:00", roomIds: [4] })).toThrow("Jam mulai");
  });

  it("rejects a booking with no valid room", () => {
    expect(() => validateRoomBookingWindow({ eventDate: "2026-09-14", startTime: "19:00", endTime: "20:00", roomIds: [0] })).toThrow("minimal satu");
  });

  it("detects overlap but allows a booking that starts exactly when another ends", () => {
    expect(hasRoomBookingTimeOverlap("19:30", "22:00", "19:00", "20:00")).toBe(true);
    expect(hasRoomBookingTimeOverlap("20:00", "22:00", "19:00", "20:00")).toBe(false);
  });
});
