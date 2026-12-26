/** Format a local calendar date without converting it to a UTC date first. */
export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
