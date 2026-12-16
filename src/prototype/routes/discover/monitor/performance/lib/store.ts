// Small localStorage helpers: persona, drafts, flags, published versions. Always wrapped in try/catch.
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem('perf:' + key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
export function save<T>(key: string, value: T) {
  try { localStorage.setItem('perf:' + key, JSON.stringify(value)) } catch { /* ignore */ }
}
export function remove(key: string) {
  try { localStorage.removeItem('perf:' + key) } catch { /* ignore */ }
}
