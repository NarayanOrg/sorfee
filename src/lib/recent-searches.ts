import { RECENT_SEARCH_LIMIT } from "@/lib/constants"

const STORAGE_KEY = "sorfee.recent-searches"

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">

function browserStorage(): StorageLike | null {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function readRecentSearches(
  storage: StorageLike | null = browserStorage(),
): string[] {
  if (!storage) return []
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return []
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []

    const seen = new Set<string>()
    return value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim().slice(0, 500))
      .filter((item) => {
        if (!item) return false
        const key = item.toLowerCase()
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .slice(0, RECENT_SEARCH_LIMIT)
  } catch {
    return []
  }
}

export function addRecentSearch(
  query: string,
  storage: StorageLike | null = browserStorage(),
): string[] {
  const value = query.trim().slice(0, 500)
  if (!value) return readRecentSearches(storage)

  const next = [
    value,
    ...readRecentSearches(storage).filter(
      (item) => item.toLowerCase() !== value.toLowerCase(),
    ),
  ].slice(0, RECENT_SEARCH_LIMIT)

  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // A full or blocked storage only loses the convenience list.
  }

  return next
}

export function clearRecentSearches(
  storage: StorageLike | null = browserStorage(),
): void {
  try {
    storage?.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
