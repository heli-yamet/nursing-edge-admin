export function mergeUniqueById<T>(
  previous: T[],
  incoming: T[],
  getItemId: (item: T) => string,
): T[] {
  if (incoming.length === 0) {
    return previous;
  }
  const seen = new Set(previous.map((item) => getItemId(item)));
  const merged = [...previous];
  for (const item of incoming) {
    const id = getItemId(item);
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    merged.push(item);
  }
  return merged;
}