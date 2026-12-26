export type LocalMonth = { year: number; month: number };

export function getMonthGrid(month: LocalMonth) {
  const first = new Date(month.year, month.month, 1, 12);
  const offset = first.getDay();
  const days = new Date(month.year, month.month + 1, 0, 12).getDate();
  const count = Math.ceil((offset + days) / 7) * 7;
  return Array.from({ length: count }, (_, index) => {
    const day = index - offset + 1;
    if (day < 1 || day > days) return null;
    return `${month.year}-${String(month.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  });
}

export function shiftLocalMonth(month: LocalMonth, amount: number): LocalMonth {
  const shifted = new Date(month.year, month.month + amount, 1, 12);
  return { year: shifted.getFullYear(), month: shifted.getMonth() };
}
