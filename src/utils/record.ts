export type UnknownRecord = Record<string, unknown>

export function getAt(obj: unknown, path: readonly string[]): unknown {
  let cur: unknown = obj
  for (const key of path) {
    if (!isPlainRecord(cur)) return undefined
    cur = cur[key]
  }
  return cur
}

export function isPlainRecord(v: unknown): v is UnknownRecord {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export function pickFirstKey(d: UnknownRecord, keys: readonly string[], fallback: string): string {
  for (const k of keys) if (k in d) return k
  return fallback
}

export function pickNumber(d: UnknownRecord, keys: readonly string[]): null | number {
  for (const k of keys) {
    const n = toFiniteNumber(d[k])
    if (n != null) return n
  }
  return null
}

export function pickString(d: UnknownRecord, keys: readonly string[]): null | string {
  for (const k of keys) {
    const v = d[k]
    if (typeof v === 'string') {
      const t = v.trim()
      if (t) return t
    }
  }
  return null
}

function toFiniteNumber(v: unknown): null | number {
  if (typeof v === 'number' && Number.isFinite(v)) return v

  if (typeof v === 'string') {
    const t = v.trim()
    if (!t) return null
    const n = Number(t)
    if (Number.isFinite(n)) return n
  }

  return null
}
