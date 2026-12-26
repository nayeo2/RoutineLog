/** Format a local calendar date without converting it to a UTC date first. */
export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function localDateFromKey(dateKey: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const date = new Date(`${dateKey}T12:00:00`);
  return Number.isNaN(date.getTime()) || localDateKey(date) !== dateKey ? null : date;
}

export function shiftLocalDateKey(dateKey: string, offset: number) {
  const date = localDateFromKey(dateKey);
  if (!date || !Number.isInteger(offset)) return null;
  date.setDate(date.getDate() + offset);
  return localDateKey(date);
}

export function getLocalWeekDateKeys(dateKey: string) {
  const date = localDateFromKey(dateKey);
  if (!date) return [];
  const sunday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay(), 12);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(sunday);
    day.setDate(sunday.getDate() + index);
    return localDateKey(day);
  });
}

export function formatMiniroomCounter(dateKey: string) {
  const date = localDateFromKey(dateKey);
  if (!date) return null;
  return { today: `${date.getMonth() + 1}${date.getDate()}`, total: String(date.getFullYear()).padStart(4, "0") };
}

export function subscribeToLocalDate(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const intervalId = window.setInterval(onChange, 60_000);
  window.addEventListener("focus", onChange);
  return () => {
    window.clearInterval(intervalId);
    window.removeEventListener("focus", onChange);
  };
}

export function getLocalTodayKey() {
  return localDateKey(new Date());
}
