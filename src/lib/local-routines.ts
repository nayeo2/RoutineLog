import { localDateKey } from "./local-date";

export type RoutineStatus = "pending" | "success" | "failed";
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type DailyRoutine = {
  id: string;
  routineDate: string;
  scheduledTime: string;
  title: string;
  status: RoutineStatus;
  failureReason: string | null;
  verificationVideoId?: string | null;
  seriesId: string | null;
  recurrenceRuleId: string | null;
  isOverride: boolean;
  createdAt: string;
  updatedAt: string;
};

export type RecurrenceRule = {
  id: string;
  seriesId: string;
  title: string;
  scheduledTime: string;
  weekdays: Weekday[];
  startDate: string;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RoutineDraft = { title: string; scheduledTime: string };
export type RecurringDraft = RoutineDraft & { weekdays: Weekday[] };
export type RoutineRepository = ReturnType<typeof createRoutineRepository>;
export type RoutineSnapshot = { state: "ready" | "error"; routines: DailyRoutine[] };

export type StorageLike = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;

const routinePrefix = "routinelog:v2:routine:";
const recurrencePrefix = "routinelog:v2:recurrence:";
const deletedOccurrencePrefix = "routinelog:v2:deleted-occurrence:";

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function assertDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("invalid-date");
  const parsed = new Date(`${value}T12:00:00`);
  if (Number.isNaN(parsed.getTime()) || localDateKey(parsed) !== value) throw new Error("invalid-date");
}

function validateDraft(draft: RoutineDraft): RoutineDraft {
  const title = draft.title.trim();
  if (!title) throw new Error("title-required");
  if (title.length > 80) throw new Error("title-too-long");
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(draft.scheduledTime)) throw new Error("invalid-time");
  return { title, scheduledTime: draft.scheduledTime };
}

function parseItem<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function occurrenceId(seriesId: string, date: string) {
  return `occurrence:${seriesId}:${date}`;
}

function isWeekday(value: number): value is Weekday {
  return Number.isInteger(value) && value >= 0 && value <= 6;
}

function weekdayForDate(dateKey: string): Weekday {
  return new Date(`${dateKey}T12:00:00`).getDay() as Weekday;
}

function compareRoutines(a: DailyRoutine, b: DailyRoutine) {
  return a.scheduledTime.localeCompare(b.scheduledTime) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}

function addLocalDays(dateKey: string, amount: number) {
  const date = new Date(`${dateKey}T12:00:00`);
  date.setDate(date.getDate() + amount);
  return localDateKey(date);
}

function validRoutine(value: unknown): value is DailyRoutine {
  if (!value || typeof value !== "object") return false;
  const routine = value as Partial<DailyRoutine>;
  return typeof routine.id === "string" && typeof routine.routineDate === "string" && typeof routine.scheduledTime === "string" && typeof routine.title === "string" && ["pending", "success", "failed"].includes(routine.status ?? "");
}

function validRule(value: unknown): value is RecurrenceRule {
  if (!value || typeof value !== "object") return false;
  const rule = value as Partial<RecurrenceRule>;
  return typeof rule.id === "string" && typeof rule.seriesId === "string" && typeof rule.title === "string" && Array.isArray(rule.weekdays);
}

export function createRoutineRepository(storage: StorageLike, notify: () => void = () => {}) {
  const getAll = <T,>(prefix: string, predicate: (value: unknown) => value is T): T[] => {
    const values: T[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const value = parseItem<unknown>(storage.getItem(key));
      if (predicate(value)) values.push(value);
    }
    return values;
  };

  const getRoutine = (id: string) => parseItem<DailyRoutine>(storage.getItem(`${routinePrefix}${id}`));
  const getAllRules = () => getAll(recurrencePrefix, validRule);
  const saveRoutine = (routine: DailyRoutine) => storage.setItem(`${routinePrefix}${routine.id}`, JSON.stringify(routine));
  const saveRule = (rule: RecurrenceRule) => storage.setItem(`${recurrencePrefix}${rule.id}`, JSON.stringify(rule));

  function ensureDate(date: string) {
    assertDateKey(date);
    const day = weekdayForDate(date);
    const rules = getAllRules();
    let created = 0;
    for (const rule of rules) {
      if (rule.startDate > date || (rule.endDate !== null && rule.endDate < date) || !rule.weekdays.includes(day)) continue;
      const id = occurrenceId(rule.seriesId, date);
      if (storage.getItem(`${deletedOccurrencePrefix}${rule.seriesId}:${date}`) || getRoutine(id)) continue;
      const now = new Date().toISOString();
      saveRoutine({
        id,
        routineDate: date,
        scheduledTime: rule.scheduledTime,
        title: rule.title,
        status: "pending",
        failureReason: null,
        seriesId: rule.seriesId,
        recurrenceRuleId: rule.id,
        isOverride: false,
        createdAt: now,
        updatedAt: now,
      });
      created += 1;
    }
    if (created > 0) notify();
    return created;
  }

  function listForDate(date: string) {
    assertDateKey(date);
    return getAll(routinePrefix, validRoutine).filter((routine) => routine.routineDate === date).sort(compareRoutines);
  }

  function listAll() {
    return getAll(routinePrefix, validRoutine);
  }

  function getForDate(date: string) {
    ensureDate(date);
    return listForDate(date);
  }

  function createOneTime(date: string, draft: RoutineDraft) {
    assertDateKey(date);
    const content = validateDraft(draft);
    const now = new Date().toISOString();
    const routine: DailyRoutine = { id: `routine:${createId()}`, routineDate: date, ...content, status: "pending", failureReason: null, seriesId: null, recurrenceRuleId: null, isOverride: false, createdAt: now, updatedAt: now };
    saveRoutine(routine);
    notify();
    return routine;
  }

  function createRecurring(date: string, draft: RecurringDraft) {
    assertDateKey(date);
    const content = validateDraft(draft);
    const weekdays = [...new Set(draft.weekdays)].filter(isWeekday).sort((a, b) => a - b);
    if (weekdays.length === 0) throw new Error("weekday-required");
    const now = new Date().toISOString();
    const seriesId = `series:${createId()}`;
    const rule: RecurrenceRule = { id: `rule:${createId()}`, seriesId, ...content, weekdays, startDate: date, endDate: null, createdAt: now, updatedAt: now };
    saveRule(rule);
    const createdOccurrence = ensureDate(date) > 0;
    notify();
    return { rule, createdOccurrence };
  }

  function editRoutine(id: string, draft: RoutineDraft) {
    const routine = getRoutine(id);
    if (!routine) throw new Error("routine-not-found");
    const content = validateDraft(draft);
    const updated: DailyRoutine = { ...routine, ...content, isOverride: routine.seriesId !== null || routine.isOverride, updatedAt: new Date().toISOString() };
    saveRoutine(updated);
    notify();
    return updated;
  }

  function getRuleForRoutine(routine: DailyRoutine) {
    if (!routine.recurrenceRuleId) return null;
    return parseItem<RecurrenceRule>(storage.getItem(`${recurrencePrefix}${routine.recurrenceRuleId}`));
  }

  function editRecurrenceFrom(routineId: string, effectiveDate: string, draft: RecurringDraft) {
    assertDateKey(effectiveDate);
    const routine = getRoutine(routineId);
    if (!routine?.seriesId || !routine.recurrenceRuleId) throw new Error("recurrence-not-found");
    const content = validateDraft(draft);
    const weekdays = [...new Set(draft.weekdays)].filter(isWeekday).sort((a, b) => a - b);
    if (weekdays.length === 0) throw new Error("weekday-required");
    const rules = getAllRules().filter((rule) => rule.seriesId === routine.seriesId);
    const source = rules.find((rule) => rule.id === routine.recurrenceRuleId);
    if (!source) throw new Error("recurrence-not-found");

    const previousDate = addLocalDays(effectiveDate, -1);
    for (const rule of rules) {
      if (rule.startDate >= effectiveDate) {
        storage.removeItem(`${recurrencePrefix}${rule.id}`);
      } else if (rule.endDate === null || rule.endDate >= effectiveDate) {
        saveRule({ ...rule, endDate: previousDate, updatedAt: new Date().toISOString() });
      }
    }

    const now = new Date().toISOString();
    const nextRule: RecurrenceRule = { id: `rule:${createId()}`, seriesId: routine.seriesId, ...content, weekdays, startDate: effectiveDate, endDate: null, createdAt: now, updatedAt: now };
    saveRule(nextRule);

    const today = localDateKey(new Date());
    for (const occurrence of getAll(routinePrefix, validRoutine).filter((item) => item.seriesId === routine.seriesId && item.routineDate >= effectiveDate && item.routineDate >= today && item.status === "pending" && !item.isOverride)) {
      if (storage.getItem(`${deletedOccurrencePrefix}${routine.seriesId}:${occurrence.routineDate}`)) continue;
      if (!weekdays.includes(weekdayForDate(occurrence.routineDate))) {
        storage.removeItem(`${routinePrefix}${occurrence.id}`);
      } else {
        saveRoutine({ ...occurrence, ...content, recurrenceRuleId: nextRule.id, updatedAt: now });
      }
    }
    notify();
    return nextRule;
  }

  function setFailed(id: string, reason: string) {
    const routine = getRoutine(id);
    if (!routine) throw new Error("routine-not-found");
    const failureReason = reason.trim();
    if (!failureReason) throw new Error("failure-reason-required");
    if (failureReason.length > 500) throw new Error("failure-reason-too-long");
    const updated = { ...routine, status: "failed" as const, failureReason, verificationVideoId: null, updatedAt: new Date().toISOString() };
    saveRoutine(updated);
    notify();
    return updated;
  }

  function resetPending(id: string) {
    const routine = getRoutine(id);
    if (!routine) throw new Error("routine-not-found");
    const updated = { ...routine, status: "pending" as const, failureReason: null, verificationVideoId: null, updatedAt: new Date().toISOString() };
    saveRoutine(updated);
    notify();
    return updated;
  }

  function setVerified(id: string, verificationVideoId: string) {
    const routine = getRoutine(id);
    if (!routine) throw new Error("routine-not-found");
    if (!verificationVideoId.trim()) throw new Error("video-required");
    const updated = { ...routine, status: "success" as const, failureReason: null, verificationVideoId, updatedAt: new Date().toISOString() };
    saveRoutine(updated);
    notify();
    return updated;
  }

  function listSeriesFrom(seriesId: string, fromDate: string) {
    assertDateKey(fromDate);
    return getAll(routinePrefix, validRoutine).filter((routine) => routine.seriesId === seriesId && routine.routineDate >= fromDate);
  }

  function deleteOccurrence(id: string) {
    const routine = getRoutine(id);
    if (!routine) throw new Error("routine-not-found");
    storage.removeItem(`${routinePrefix}${id}`);
    if (routine.seriesId) storage.setItem(`${deletedOccurrencePrefix}${routine.seriesId}:${routine.routineDate}`, "1");
    notify();
  }

  function deleteFutureOccurrences(id: string, fromDate: string) {
    assertDateKey(fromDate);
    const routine = getRoutine(id);
    if (!routine?.seriesId) throw new Error("recurrence-not-found");
    const seriesId = routine.seriesId;
    const previousDate = addLocalDays(fromDate, -1);
    for (const rule of getAllRules().filter((item) => item.seriesId === seriesId)) {
      if (rule.startDate >= fromDate) storage.removeItem(`${recurrencePrefix}${rule.id}`);
      else if (rule.endDate === null || rule.endDate >= fromDate) saveRule({ ...rule, endDate: previousDate, updatedAt: new Date().toISOString() });
    }
    const removed = getAll(routinePrefix, validRoutine).filter((item) => item.seriesId === seriesId && item.routineDate >= fromDate && item.status === "pending");
    for (const item of removed) storage.removeItem(`${routinePrefix}${item.id}`);
    notify();
    return removed.length;
  }

  function editRuleFrom(ruleId: string, effectiveDate: string, draft: RecurringDraft) {
    assertDateKey(effectiveDate);
    const source = getAllRules().find((rule) => rule.id === ruleId);
    if (!source) throw new Error("recurrence-not-found");
    const content = validateDraft(draft);
    const weekdays = [...new Set(draft.weekdays)].filter(isWeekday).sort((a, b) => a - b);
    if (weekdays.length === 0) throw new Error("weekday-required");
    const rules = getAllRules().filter((rule) => rule.seriesId === source.seriesId);
    const previousDate = addLocalDays(effectiveDate, -1);
    for (const rule of rules) {
      if (rule.startDate >= effectiveDate) storage.removeItem(`${recurrencePrefix}${rule.id}`);
      else if (rule.endDate === null || rule.endDate >= effectiveDate) saveRule({ ...rule, endDate: previousDate, updatedAt: new Date().toISOString() });
    }
    const now = new Date().toISOString();
    const nextRule: RecurrenceRule = { id: `rule:${createId()}`, seriesId: source.seriesId, ...content, weekdays, startDate: effectiveDate, endDate: null, createdAt: now, updatedAt: now };
    saveRule(nextRule);
    for (const occurrence of getAll(routinePrefix, validRoutine).filter((item) => item.seriesId === source.seriesId && item.routineDate >= effectiveDate && item.status === "pending" && !item.isOverride)) {
      if (storage.getItem(`${deletedOccurrencePrefix}${source.seriesId}:${occurrence.routineDate}`)) continue;
      if (!weekdays.includes(weekdayForDate(occurrence.routineDate))) storage.removeItem(`${routinePrefix}${occurrence.id}`);
      else saveRoutine({ ...occurrence, ...content, recurrenceRuleId: nextRule.id, updatedAt: now });
    }
    notify();
    return nextRule;
  }

  function deleteRuleFrom(ruleId: string, fromDate: string) {
    assertDateKey(fromDate);
    const source = getAllRules().find((rule) => rule.id === ruleId);
    if (!source) throw new Error("recurrence-not-found");
    const previousDate = addLocalDays(fromDate, -1);
    for (const rule of getAllRules().filter((item) => item.seriesId === source.seriesId)) {
      if (rule.startDate >= fromDate) storage.removeItem(`${recurrencePrefix}${rule.id}`);
      else if (rule.endDate === null || rule.endDate >= fromDate) saveRule({ ...rule, endDate: previousDate, updatedAt: new Date().toISOString() });
    }
    const removed = getAll(routinePrefix, validRoutine).filter((item) => item.seriesId === source.seriesId && item.routineDate >= fromDate && item.status === "pending");
    for (const item of removed) storage.removeItem(`${routinePrefix}${item.id}`);
    notify();
    return removed;
  }

  return { ensureDate, listForDate, listAll, getForDate, createOneTime, createRecurring, editRoutine, getRuleForRoutine, editRecurrenceFrom, editRuleFrom, deleteRuleFrom, setFailed, resetPending, setVerified, listSeriesFrom, deleteOccurrence, deleteFutureOccurrences, getAllRules };
}

export function getLocalRoutineRepository(): RoutineRepository | null {
  if (typeof window === "undefined") return null;
  try {
    return createRoutineRepository(window.localStorage, () => window.dispatchEvent(new Event("routine-log:routines-change")));
  } catch {
    return null;
  }
}

export function subscribeToRoutineChanges(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener("routine-log:routines-change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("routine-log:routines-change", onChange);
  };
}

const routineSnapshots = new Map<string, { signature: string; snapshot: RoutineSnapshot }>();
export const emptyRoutineSnapshot: RoutineSnapshot = { state: "ready", routines: [] };
const unavailableRoutineSnapshot: RoutineSnapshot = { state: "error", routines: [] };

export function getLocalRoutineSnapshot(date: string): RoutineSnapshot {
  const repository = getLocalRoutineRepository();
  if (!repository) return unavailableRoutineSnapshot;
  try {
    const routines = repository.listForDate(date);
    const signature = JSON.stringify(routines);
    const previous = routineSnapshots.get(date);
    if (previous?.signature === signature) return previous.snapshot;
    const snapshot = { state: "ready" as const, routines };
    routineSnapshots.set(date, { signature, snapshot });
    return snapshot;
  } catch {
    return unavailableRoutineSnapshot;
  }
}
