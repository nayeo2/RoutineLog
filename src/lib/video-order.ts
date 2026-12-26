export function reconcileVideoOrder(saved: unknown, chronological: string[]) {
  const valid = new Set(chronological);
  const preferred = Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string" && valid.has(id)) : [];
  return [...new Set([...preferred, ...chronological])];
}

export function moveVideoOrder(order: string[], id: string, direction: -1 | 1) {
  const current = order.indexOf(id);
  const nextIndex = current + direction;
  if (current < 0 || nextIndex < 0 || nextIndex >= order.length) return order;
  const next = [...order];
  [next[current], next[nextIndex]] = [next[nextIndex], next[current]];
  return next;
}
