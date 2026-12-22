type Entry = { expires: number; value: Promise<unknown> };

const store = new Map<string, Entry>();
const MAX_ENTRIES = 500;

/**
 * Short-lived in-process cache for public reads. Unlike the Next.js data cache it
 * keeps Date objects intact, and it avoids repeated round trips to the remote database.
 */
export function memoryCache<A extends unknown[], R>(
  fn: (...args: A) => Promise<R>,
  keyPrefix: string,
  ttlMs = 60_000,
) {
  return (...args: A): Promise<R> => {
    const key = `${keyPrefix}:${JSON.stringify(args)}`;
    const now = Date.now();
    const hit = store.get(key);
    if (hit && hit.expires > now) return hit.value as Promise<R>;

    const value = fn(...args).catch((error) => {
      store.delete(key);
      throw error;
    });
    if (store.size >= MAX_ENTRIES) {
      const oldest = store.keys().next().value;
      if (oldest !== undefined) store.delete(oldest);
    }
    store.set(key, { expires: now + ttlMs, value });
    return value;
  };
}
