const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
})

export function formatCount(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "Unknown"
  }
  return compact.format(value)
}

export function formatPrice(
  value: number | null | undefined,
  currency: string | null | undefined,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "Price unknown"
  }

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: value < 10 ? 2 : 0,
    }).format(value)
  } catch {
    return `${currency || "$"}${value.toFixed(2)}`
  }
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
    return "Unknown length"
  }
  const whole = Math.max(1, Math.round(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`
}

export function formatScore(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—"
  }
  return Math.round(value).toString()
}

export function safeUrl(value: string | null | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null
  } catch {
    return null
  }
}

export function hostnameOf(value: string | null | undefined): string | null {
  const url = safeUrl(value)
  return url ? new URL(url).hostname : null
}

export function escapeMarkdown(value: string): string {
  return value.replace(/([\\`*_[\]()#+\-.!|>])/g, "\\$1").replace(/\s+/g, " ")
}
