import { describe, expect, it, vi } from "vitest";
import { getTodayIsoDate, isIsoDate } from "@/lib/dates";

describe("getTodayIsoDate", () => {
  it("returns the date in the hospital's time zone", () => {
    // 20:00 UTC on 30 Nov is already 01:30 on 1 Dec in India.
    expect(getTodayIsoDate(new Date("2026-11-30T20:00:00Z"))).toBe(
      "2026-12-01",
    );
    expect(getTodayIsoDate(new Date("2026-11-30T10:00:00Z"))).toBe(
      "2026-11-30",
    );
  });

  it("uses the current time by default", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-02-03T06:00:00Z"));

    expect(getTodayIsoDate()).toBe("2026-02-03");

    vi.useRealTimers();
  });
});

describe("isIsoDate", () => {
  it("accepts real calendar dates", () => {
    expect(isIsoDate("2026-11-30")).toBe(true);
    expect(isIsoDate("2024-02-29")).toBe(true);
  });

  it("rejects other formats and dates that do not exist", () => {
    expect(isIsoDate("30-11-2026")).toBe(false);
    expect(isIsoDate("2026-11-31")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("")).toBe(false);
  });
});
