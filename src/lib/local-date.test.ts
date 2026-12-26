import { describe, expect, it } from "vitest";
import { localDateKey } from "./local-date";

describe("localDateKey", () => {
  it("formats the local calendar date without UTC truncation", () => {
    expect(localDateKey(new Date(2026, 0, 2, 0, 15))).toBe("2026-01-02");
  });

  it("pads month and day", () => {
    expect(localDateKey(new Date(2026, 2, 4, 12))).toBe("2026-03-04");
  });
});
