const dailyNotePrefix = "routinelog:daily-note:";

export function dailyNoteKey(dateKey: string) {
  return `${dailyNotePrefix}${dateKey}`;
}

export function subscribeDailyNote(dateKey: string, onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const key = dailyNoteKey(dateKey);
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(`routine-log:note:${dateKey}`, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(`routine-log:note:${dateKey}`, onStoreChange);
  };
}

export function readDailyNote(dateKey: string) {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(dailyNoteKey(dateKey)) ?? "";
  } catch {
    return "";
  }
}

export function writeDailyNote(dateKey: string, value: string) {
  if (typeof window === "undefined") return false;
  try {
    const key = dailyNoteKey(dateKey);
    if (value.length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    window.dispatchEvent(new Event(`routine-log:note:${dateKey}`));
    return true;
  } catch {
    return false;
  }
}
