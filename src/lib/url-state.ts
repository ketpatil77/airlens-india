export function readURLState(search: string, key: string, defaultValue: string, values: readonly string[]) {
  const requested = new URLSearchParams(search).get(key)?.toLowerCase();
  return values.find((value) => value.toLowerCase() === requested) ?? defaultValue;
}

export function urlWithState(current: URL, key: string, value: string, defaultValue: string) {
  const updated = new URL(current);
  if (value === defaultValue) {
    if (updated.searchParams.has(key)) updated.searchParams.delete(key);
  } else if (updated.searchParams.get(key) !== value) {
    updated.searchParams.set(key, value);
  }
  return updated.pathname + updated.search + updated.hash;
}
