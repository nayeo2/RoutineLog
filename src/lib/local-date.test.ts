import { describe, expect, it } from "vitest";
import { formatMiniroomCounter, getLocalWeekDateKeys, localDateKey, localDateFromKey, shiftLocalDateKey } from "./local-date";

describe("localDateKey", () => {
  it("formats the local calendar date without UTC truncation", () => {
    expect(localDateKey(new Date(2026, 0, 2, 0, 15))).toBe("2026-01-02");
  });

  it("pads month and day", () => {
    expect(localDateKey(new Date(2026, 2, 4, 12))).toBe("2026-03-04");
  });
});

describe("local date browsing", () => {
  it("returns a Sunday through Saturday week across month boundaries", () => {
    expect(getLocalWeekDateKeys("2026-08-01")).toEqual([
      "2026-07-26", "2026-07-27", "2026-07-28", "2026-07-29", "2026-07-30", "2026-07-31", "2026-08-01",
    ]);
  });

  it("shifts local dates across year boundaries without UTC truncation", () => {
    expect(shiftLocalDateKey("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftLocalDateKey("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("rejects invalid calendar dates", () => {
    expect(localDateFromKey("2026-02-30")).toBeNull();
    expect(localDateFromKey("2026-2-03")).toBeNull();
  });
});

describe("miniroom counter", () => {
  it.each([
    ["2026-01-01", "11", "2026"],
    ["2026-01-10", "110", "2026"],
    ["2026-10-01", "101", "2026"],
    ["2026-12-27", "1227", "2026"],
  ])("formats the local date %s as TODAY %s and TOTAL %s", (date, today, total) => {
    expect(formatMiniroomCounter(date)).toEqual({ today, total });
  });
});
