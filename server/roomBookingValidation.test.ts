import { describe, expect, it } from "vitest";
import { hasRoomBookingTimeOverlap, uniqueRoomIds, validateRoomBookingDate, validateRoomBookingWindow } from "./roomBookingValidation";

describe("room booking validation", () => {
  it("removes duplicate and invalid room IDs", () => {
    expect(uniqueRoomIds([4, 4, 7, 0, -1, 7])).toEqual([4, 7]);
  });

  it("accepts strict YYYY-MM-DD and rejects reversed or impossible dates", () => {
    const referenceDate = new Date("2026-08-01T00:00:00.000Z");
    expect(() => validateRoomBookingDate("2026-08-25", referenceDate)).not.toThrow();
    expect(() => validateRoomBookingDate("2026-25-08", referenceDate)).toThrow("YYYY-MM-DD");
    expect(() => validateRoomBookingDate("2026-02-30", referenceDate)).toThrow("Tanggal tidak valid");
    expect(() => validateRoomBookingDate("26-08-25", referenceDate)).toThrow("YYYY-MM-DD");
  });

  it("rejects booking dates that have already passed", () => {
    const referenceDate = new Date("2026-08-25T00:00:00.000Z");
    expect(() => validateRoomBookingDate("2026-08-24", referenceDate)).toThrow("sudah berlalu");
    expect(() => validateRoomBookingDate("2026-08-25", referenceDate)).not.toThrow();
  });

  it("rejects a non-positive booking interval", () => {
    const referenceDate = new Date("2026-09-01T00:00:00.000Z");
    expect(() => validateRoomBookingWindow({ eventDate: "2026-09-14", startTime: "19:00", endTime: "19:00", roomIds: [4] }, referenceDate)).toThrow("Jam mulai");
    expect(() => validateRoomBookingWindow({ eventDate: "2026-09-14", startTime: "20:00", endTime: "19:00", roomIds: [4] }, referenceDate)).toThrow("Jam mulai");
  });

  it("rejects a booking with no valid room", () => {
    expect(() => validateRoomBookingWindow({ eventDate: "2026-09-14", startTime: "19:00", endTime: "20:00", roomIds: [0] }, new Date("2026-09-01T00:00:00.000Z"))).toThrow("minimal satu");
  });

  it("detects overlap but allows a booking that starts exactly when another ends", () => {
    expect(hasRoomBookingTimeOverlap("19:30", "22:00", "19:00", "20:00")).toBe(true);
    expect(hasRoomBookingTimeOverlap("20:00", "22:00", "19:00", "20:00")).toBe(false);
  });
});
