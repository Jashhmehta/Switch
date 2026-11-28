/** Small immutable list helpers shared by the repeatable profile editors. */

export function patchAt<T>(items: readonly T[], index: number, change: Partial<T>): T[] {
  const next = [...items];
  next[index] = { ...next[index], ...change };
  return next;
}

export function removeAt<T>(items: readonly T[], index: number): T[] {
  return items.filter((_, i) => i !== index);
}

export function moveBy<T>(items: readonly T[], index: number, delta: number): T[] {
  const next = [...items];
  const target = index + delta;
  if (target < 0 || target >= next.length) {
    return next;
  }
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function valueOf(event: Event): string {
  return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
}
