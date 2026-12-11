/** Small, defensive wrapper around localStorage (private mode / quota safe). */
const PREFIX = 'yumori-playground:';

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key: string) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

/** Merge stored data onto defaults so new fields added in updates always exist. */
export function mergeDefaults<T>(defaults: T, stored: unknown): T {
  if (stored === null || typeof stored !== 'object' || Array.isArray(stored)) {
    return (stored === undefined ? defaults : (stored as T)) ?? defaults;
  }
  if (typeof defaults !== 'object' || defaults === null || Array.isArray(defaults)) return stored as T;
  const out: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
  for (const [k, v] of Object.entries(stored as Record<string, unknown>)) {
    const d = (defaults as Record<string, unknown>)[k];
    if (d && typeof d === 'object' && !Array.isArray(d) && v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = mergeDefaults(d, v);
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}
