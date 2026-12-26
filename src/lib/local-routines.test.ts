import { describe, expect, it } from "vitest";
import { createRoutineRepository, type StorageLike } from "./local-routines";

class MemoryStorage implements StorageLike {
  private items = new Map<string, string>();
  get length() { return this.items.size; }
  key(index: number) { return [...this.items.keys()][index] ?? null; }
  getItem(key: string) { return this.items.get(key) ?? null; }
  setItem(key: string, value: string) { this.items.set(key, value); }
  removeItem(key: string) { this.items.delete(key); }
}

function nextDateForWeekday(weekday: number, offset = 1) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  const daysAhead = (weekday - date.getDay() + 7) % 7 || 7;
  date.setDate(date.getDate() + daysAhead + (offset - 1) * 7);
  return String(date.getFullYear()).padStart(4, "0") + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

describe("local routine repository", () => {
  it("persists one-time routines, edits past records, and sorts by time", () => {
    const storage = new MemoryStorage();
    const repository = createRoutineRepository(storage);
    repository.createOneTime("2026-01-02", { title: "저녁 산책", scheduledTime: "19:00" });
    const later = repository.createOneTime("2026-01-02", { title: "아침 스트레칭", scheduledTime: "07:30" });
    const reloaded = createRoutineRepository(storage);

    expect(reloaded.getForDate("2026-01-02").map((routine) => routine.title)).toEqual(["아침 스트레칭", "저녁 산책"]);
    reloaded.editRoutine(later.id, { title: "아침 운동", scheduledTime: "06:45" });
    expect(createRoutineRepository(storage).getForDate("2026-01-02")[0].title).toBe("아침 운동");
  });

  it("creates recurring occurrences even when a one-time routine exists and never duplicates them", () => {
    const repository = createRoutineRepository(new MemoryStorage());
    const sunday = nextDateForWeekday(0);
    repository.createOneTime(sunday, { title: "물 마시기", scheduledTime: "08:00" });
    const created = repository.createRecurring(sunday, { title: "주간 정리", scheduledTime: "09:00", weekdays: [0] });

    expect(created.createdOccurrence).toBe(true);
    expect(repository.ensureDate(sunday)).toBe(0);
    expect(repository.getForDate(sunday)).toHaveLength(2);
  });

  it("keeps occurrence creation idempotent across repository instances", () => {
    const storage = new MemoryStorage();
    const firstTab = createRoutineRepository(storage);
    const secondTab = createRoutineRepository(storage);
    const sunday = nextDateForWeekday(0);
    firstTab.createRecurring(sunday, { title: "주간 정리", scheduledTime: "09:00", weekdays: [0] });

    expect(secondTab.ensureDate(sunday)).toBe(0);
    expect(secondTab.listForDate(sunday)).toHaveLength(1);
  });

  it("starts a recurrence on the next matching weekday when the selected date does not match", () => {
    const storage = new MemoryStorage();
    const repository = createRoutineRepository(storage);
    const monday = nextDateForWeekday(1);
    const tuesday = new Date(monday + "T12:00:00");
    tuesday.setDate(tuesday.getDate() + 1);
    const selectedDate = String(tuesday.getFullYear()).padStart(4, "0") + "-" + String(tuesday.getMonth() + 1).padStart(2, "0") + "-" + String(tuesday.getDate()).padStart(2, "0");
    const created = repository.createRecurring(selectedDate, { title: "매주 월요일", scheduledTime: "08:00", weekdays: [1] });

    const followingMonday = new Date(selectedDate + "T12:00:00");
    followingMonday.setDate(followingMonday.getDate() + 6);
    const followingMondayKey = String(followingMonday.getFullYear()).padStart(4, "0") + "-" + String(followingMonday.getMonth() + 1).padStart(2, "0") + "-" + String(followingMonday.getDate()).padStart(2, "0");
    expect(created.createdOccurrence).toBe(false);
    expect(repository.getForDate(monday)).toHaveLength(0);
    expect(repository.getForDate(followingMondayKey)).toHaveLength(1);
  });

  it("keeps a deleted recurring occurrence suppressed on later date lookups", () => {
    const storage = new MemoryStorage();
    const repository = createRoutineRepository(storage);
    const sunday = nextDateForWeekday(0);
    repository.createRecurring(sunday, { title: "산책", scheduledTime: "08:00", weekdays: [0] });
    const occurrence = repository.getForDate(sunday)[0];
    repository.deleteOccurrence(occurrence.id);

    const reloaded = createRoutineRepository(storage);
    expect(reloaded.ensureDate(sunday)).toBe(0);
    expect(reloaded.getForDate(sunday)).toHaveLength(0);
  });

  it("changes recurrence versions without overwriting past or edited exceptions", () => {
    const repository = createRoutineRepository(new MemoryStorage());
    const sunday = nextDateForWeekday(0);
    repository.createRecurring(sunday, { title: "정리", scheduledTime: "08:00", weekdays: [0] });
    const pastOccurrence = repository.getForDate(sunday)[0];
    repository.editRoutine(pastOccurrence.id, { title: "나만 수정한 정리", scheduledTime: "07:00" });
    const nextSunday = nextDateForWeekday(0, 2);
    const nextMondayDate = new Date(nextSunday + "T12:00:00");
    nextMondayDate.setDate(nextMondayDate.getDate() + 1);
    const nextMonday = String(nextMondayDate.getFullYear()).padStart(4, "0") + "-" + String(nextMondayDate.getMonth() + 1).padStart(2, "0") + "-" + String(nextMondayDate.getDate()).padStart(2, "0");
    const pending = repository.getForDate(nextSunday)[0];
    repository.editRecurrenceFrom(pending.id, nextSunday, { title: "새 정리", scheduledTime: "09:00", weekdays: [1] });

    expect(repository.getForDate(sunday)[0].title).toBe("나만 수정한 정리");
    expect(repository.getForDate(nextSunday)).toHaveLength(0);
    expect(repository.getForDate(nextMonday).map((routine) => routine.title)).toContain("새 정리");
  });

  it("deletes a selected recurring date and later records while preserving earlier history", () => {
    const repository = createRoutineRepository(new MemoryStorage());
    const firstSunday = nextDateForWeekday(0);
    const secondSunday = nextDateForWeekday(0, 2);
    const thirdSunday = nextDateForWeekday(0, 3);
    repository.createRecurring(firstSunday, { title: "주간 점검", scheduledTime: "10:00", weekdays: [0] });
    const historical = repository.getForDate(firstSunday)[0];
    const future = repository.getForDate(secondSunday)[0];
    repository.getForDate(thirdSunday);

    expect(repository.deleteFutureOccurrences(future.id, secondSunday)).toBe(2);
    expect(repository.getForDate(firstSunday).map((routine) => routine.id)).toContain(historical.id);
    expect(repository.getForDate(secondSunday)).toHaveLength(0);
    expect(repository.getForDate(thirdSunday)).toHaveLength(0);
  });

  it("keeps completed occurrences when deleting a recurrence from a selected date onward", () => {
    const repository = createRoutineRepository(new MemoryStorage());
    const first = nextDateForWeekday(0);
    const second = nextDateForWeekday(0, 2);
    const third = nextDateForWeekday(0, 3);
    repository.createRecurring(first, { title: "산책", scheduledTime: "08:00", weekdays: [0] });
    const completed = repository.getForDate(second)[0];
    repository.setVerified(completed.id, "saved-video");
    const pending = repository.getForDate(third)[0];
    expect(repository.deleteFutureOccurrences(completed.id, second)).toBe(1);
    expect(repository.listForDate(second).map((item) => item.id)).toContain(completed.id);
    expect(repository.listForDate(third).map((item) => item.id)).not.toContain(pending.id);
    expect(repository.getForDate(nextDateForWeekday(0, 4))).toHaveLength(0);
  });

  it("edits and ends recurrence rules from an effective date without replacing completed history", () => {
    const repository = createRoutineRepository(new MemoryStorage());
    const sunday = nextDateForWeekday(0);
    const created = repository.createRecurring(sunday, { title: "주간 정리", scheduledTime: "09:00", weekdays: [0] });
    const completed = repository.getForDate(sunday)[0];
    repository.setVerified(completed.id, "saved-video");
    const monday = new Date(sunday + "T12:00:00");
    monday.setDate(monday.getDate() + 1);
    const mondayKey = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, "0")}-${String(monday.getDate()).padStart(2, "0")}`;
    const next = repository.editRuleFrom(created.rule.id, mondayKey, { title: "새 정리", scheduledTime: "10:20", weekdays: [1] });
    expect(next.startDate).toBe(mondayKey);
    expect(repository.getForDate(sunday)[0].title).toBe("주간 정리");
    expect(repository.ensureDate(mondayKey)).toBe(1);
    expect(repository.ensureDate(mondayKey)).toBe(0);
    const removed = repository.deleteRuleFrom(next.id, mondayKey);
    expect(removed).toHaveLength(1);
    expect(repository.getForDate(mondayKey)).toHaveLength(0);
  });

  it("requires a failure reason and provides a pending reset", () => {
    const repository = createRoutineRepository(new MemoryStorage());
    const routine = repository.createOneTime("2026-01-02", { title: "물 마시기", scheduledTime: "09:00" });
    expect(() => repository.setFailed(routine.id, "  ")).toThrow("failure-reason-required");
    expect(repository.setFailed(routine.id, "시간이 부족했어요").failureReason).toBe("시간이 부족했어요");
    expect(repository.resetPending(routine.id).status).toBe("pending");
  });

  it("stores a video reference before allowing success and clears it on later state changes", () => {
    const repository = createRoutineRepository(new MemoryStorage());
    const routine = repository.createOneTime("2026-01-02", { title: "산책", scheduledTime: "08:00" });
    const verified = repository.setVerified(routine.id, "saved-video-1");
    expect(verified.status).toBe("success");
    expect(verified.verificationVideoId).toBe("saved-video-1");
    expect(repository.setFailed(routine.id, "비가 왔어요").verificationVideoId).toBeNull();
  });

  it("validates title, time, weekdays, and date", () => {
    const repository = createRoutineRepository(new MemoryStorage());
    expect(() => repository.createOneTime("2026-02-30", { title: "산책", scheduledTime: "08:00" })).toThrow("invalid-date");
    expect(() => repository.createOneTime("2026-01-02", { title: "  ", scheduledTime: "08:00" })).toThrow("title-required");
    expect(() => repository.createOneTime("2026-01-02", { title: "산책", scheduledTime: "24:00" })).toThrow("invalid-time");
    expect(() => repository.createRecurring("2026-01-02", { title: "산책", scheduledTime: "08:00", weekdays: [] })).toThrow("weekday-required");
  });
});
