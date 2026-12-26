import { describe, expect, it } from "vitest";
import { getRoutineMinuteOptions } from "./routine-time";

describe("routine minute choices", () => {
  it("offers only ten-minute intervals for new routines", () => {
    expect(getRoutineMinuteOptions()).toEqual(["00", "10", "20", "30", "40", "50"]);
  });

  it("keeps an existing off-interval minute available without rounding it", () => {
    expect(getRoutineMinuteOptions("07")).toEqual(["00", "07", "10", "20", "30", "40", "50"]);
    expect(getRoutineMinuteOptions("07").find((minute) => minute === "07")).toBe("07");
  });
});
