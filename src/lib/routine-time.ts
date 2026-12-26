const intervalMinutes = Array.from({ length: 6 }, (_, index) => String(index * 10).padStart(2, "0"));

export function getRoutineMinuteOptions(savedMinute?: string) {
  if (!savedMinute || !/^\d{2}$/.test(savedMinute) || intervalMinutes.includes(savedMinute)) return intervalMinutes;
  return [...intervalMinutes, savedMinute].sort((a, b) => Number(a) - Number(b));
}
