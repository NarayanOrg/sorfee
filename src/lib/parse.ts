export function readRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function readArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

export function readString(value: unknown, max = 2000): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  if (!trimmed) return null
  return trimmed.slice(0, max)
}

export function readNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null
  }
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  if (!trimmed) return null
  const parsed = Number(trimmed.replace(/[, ]/g, ""))
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
}

export function parseCount(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null
  }
  if (typeof value !== "string") return null

  const match = value.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*([kmb])?/i)
  if (!match) return null

  const base = Number(match[1])
  if (!Number.isFinite(base)) return null

  const unit = (match[2] || "").toLowerCase()
  const multiplier = unit === "k" ? 1e3 : unit === "m" ? 1e6 : unit === "b" ? 1e9 : 1
  return base * multiplier
}

export function parsePrice(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null
  }
  if (typeof value !== "string") return null

  const match = value.replace(/\s/g, "").match(/\d[\d.,]*/)
  if (!match) return null

  const raw = match[0].replace(/[.,]+$/, "")
  const lastComma = raw.lastIndexOf(",")
  const lastDot = raw.lastIndexOf(".")

  let normalized = raw
  if (lastComma >= 0 && lastDot >= 0) {
    // Both separators present: the rightmost one is the decimal separator.
    normalized =
      lastComma > lastDot
        ? raw.replace(/\./g, "").replace(",", ".")
        : raw.replace(/,/g, "")
  } else if (lastComma >= 0) {
    normalized =
      raw.length - lastComma === 4 ? raw.replace(/,/g, "") : raw.replace(",", ".")
  } else if (lastDot >= 0) {
    const groups = raw.split(".")
    const thousands =
      groups.length > 2 || (groups.length === 2 && groups[1].length === 3)
    normalized = thousands ? raw.replace(/\./g, "") : raw
  }

  const parsed = Number(normalized)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
}

/** TikTok commerce values arrive as `{ value, source }`; plain values pass through. */
export function unwrapField(value: unknown): unknown {
  const record = readRecord(value)
  if (record && "value" in record) return record.value
  return value
}

export function readFieldString(value: unknown, max = 2000): string | null {
  return readString(unwrapField(value), max)
}

export function readFieldNumber(value: unknown): number | null {
  return readNumber(unwrapField(value))
}

export function deepGet(value: unknown, path: string): unknown {
  let current: unknown = value
  for (const key of path.split(".")) {
    const record = readRecord(current)
    if (!record) return undefined
    current = record[key]
  }
  return current
}

export function firstString(...values: unknown[]): string | null {
  for (const value of values) {
    const found = readString(value)
    if (found) return found
  }
  return null
}

export function firstNumber(...values: unknown[]): number | null {
  for (const value of values) {
    const found = readNumber(value)
    if (found !== null) return found
  }
  return null
}

export function firstCount(...values: unknown[]): number | null {
  for (const value of values) {
    const found = parseCount(value)
    if (found !== null && found > 0) return found
  }
  return null
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
