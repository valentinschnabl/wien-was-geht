import { describe, it, expect } from "vitest";
import {
  formatEventDateRange,
  isSameViennaDay,
  isViennaAllDay,
  viennaDayEnd,
  viennaDayStart,
} from "./vienna-time";

describe("vienna-time", () => {
  it("finds Vienna day boundaries in winter (UTC+1) and summer (UTC+2)", () => {
    const winter = new Date("2026-12-15T10:00:00Z");
    expect(viennaDayStart(winter).toISOString()).toBe("2026-12-14T23:00:00.000Z");
    expect(viennaDayEnd(winter).toISOString()).toBe("2026-12-15T22:59:59.999Z");
    expect(viennaDayStart(winter, 1).toISOString()).toBe("2026-12-15T23:00:00.000Z");

    const summer = new Date("2026-07-10T10:00:00Z");
    expect(viennaDayStart(summer).toISOString()).toBe("2026-07-09T22:00:00.000Z");
  });

  it("uses the Vienna date, not the UTC date, late in the evening", () => {
    // 23:30 UTC on 15 Dec is already 00:30 on 16 Dec in Vienna
    const lateUtc = new Date("2026-12-15T23:30:00Z");
    expect(viennaDayStart(lateUtc).toISOString()).toBe("2026-12-15T23:00:00.000Z");
  });

  it("handles the DST switch days and month ends", () => {
    // 29 Mar 2026: clocks go forward, the day is 23 hours long
    const dstDay = new Date("2026-03-29T12:00:00Z");
    expect(viennaDayStart(dstDay).toISOString()).toBe("2026-03-28T23:00:00.000Z");
    expect(viennaDayStart(dstDay, 1).toISOString()).toBe("2026-03-29T22:00:00.000Z");
    // 31 Dec + 1 day = 1 Jan
    expect(viennaDayStart(new Date("2026-12-31T12:00:00Z"), 1).toISOString()).toBe("2026-12-31T23:00:00.000Z");
  });

  it("recognises all-day listings and same-day ranges in Vienna time", () => {
    expect(isViennaAllDay(new Date("2026-12-14T23:00:00Z"), new Date("2026-12-15T22:59:00Z"))).toBe(true);
    expect(isViennaAllDay(new Date("2026-12-15T19:00:00Z"), null)).toBe(false);
    expect(isSameViennaDay(new Date("2026-12-15T22:30:00Z"), new Date("2026-12-15T23:30:00Z"))).toBe(false);
  });

  it("formats times in Vienna time regardless of the machine's timezone", () => {
    expect(formatEventDateRange("2026-12-15T19:00:00Z", "2026-12-15T22:00:00Z", "de")).toBe(
      "15. Dez. 2026, 20:00 – 23:00"
    );
    expect(formatEventDateRange("2026-12-14T23:00:00Z", "2026-12-15T22:59:00Z", "de")).toBe("15. Dez. 2026");
    expect(formatEventDateRange("2026-12-11T23:00:00Z", "2027-01-18T22:00:00Z", "en")).toBe(
      "Dec 12, 2026 – Jan 18, 2027"
    );
  });
});
