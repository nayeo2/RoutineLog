import { describe, expect, it } from "vitest";
import { getMonthGrid, shiftLocalMonth } from "./local-month";

describe("local month calendar", () => {
  it("builds Sunday-first grids across leap years and year boundaries", () => {
    const leap = getMonthGrid({ year: 2028, month: 1 });
    expect(leap.filter(Boolean)).toHaveLength(29);
    expect(leap[2]).toBe("2028-02-01");
    expect(shiftLocalMonth({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftLocalMonth({ year: 2027, month: 0 }, -1)).toEqual({ year: 2026, month: 11 });
  });
});
