import { describe, expect, it } from "vitest";
import { moveVideoOrder, reconcileVideoOrder } from "./video-order";

describe("date video order", () => {
  it("preserves a saved order and filters deleted or invalid references", () => {
    expect(reconcileVideoOrder(["b", "missing", "a", "b"], ["a", "b", "c"])).toEqual(["b", "a", "c"]);
  });

  it("moves one clip without mutating the source list", () => {
    const order = ["a", "b", "c"];
    expect(moveVideoOrder(order, "c", -1)).toEqual(["a", "c", "b"]);
    expect(order).toEqual(["a", "b", "c"]);
  });
});
