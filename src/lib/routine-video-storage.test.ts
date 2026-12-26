import { describe, expect, it } from "vitest";
import { getRoutineVideoObjectKey, validateRoutineVideoDuration } from "./routine-video-storage";

describe("routine video metadata rules", () => {
  it("accepts the 15-second boundary and rejects unknown or longer durations", () => {
    expect(() => validateRoutineVideoDuration(15)).not.toThrow();
    expect(() => validateRoutineVideoDuration(15.001)).toThrow("video-duration-invalid");
    expect(() => validateRoutineVideoDuration(Number.NaN)).toThrow("video-duration-invalid");
    expect(() => validateRoutineVideoDuration(0)).toThrow("video-duration-invalid");
  });

  it("preserves the source container extension in the local storage key", () => {
    expect(getRoutineVideoObjectKey("2026-03-04", "routine:abc-1", "video-1", "video/quicktime")).toBe("2026-03-04/routine_abc-1_video-1.mov");
    expect(getRoutineVideoObjectKey("2026-03-04", "routine:abc-1", "video-2", "video/webm;codecs=vp8")).toBe("2026-03-04/routine_abc-1_video-2.webm");
    expect(getRoutineVideoObjectKey("2026-03-04", "routine:abc-1", "video-3", "video/mp4")).toBe("2026-03-04/routine_abc-1_video-3.mp4");
    expect(() => getRoutineVideoObjectKey("2026-03-04", "routine:abc-1", "video-4", "video/unsupported")).toThrow("unsupported-video-format");
  });
});
