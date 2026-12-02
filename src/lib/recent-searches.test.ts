import { describe, expect, it } from "vitest"

import {
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
} from "./recent-searches"

function stubStorage(initial: string | null = null) {
  let value = initial
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      value = next
    },
    removeItem: () => {
      value = null
    },
    value: () => value,
  }
}

describe("recent searches", () => {
  it("moves a repeated query to the front without duplicates", () => {
    const storage = stubStorage(JSON.stringify(["pet hair remover", "mount"]))
    const next = addRecentSearch("Pets Hair Remover", storage)

    expect(next[0]).toBe("Pets Hair Remover")
    expect(
      next.filter((item) => item.toLowerCase() === "pets hair remover"),
    ).toHaveLength(1)
  })

  it("ignores broken storage and clears cleanly", () => {
    expect(readRecentSearches(stubStorage("{not json"))).toEqual([])

    const storage = stubStorage(JSON.stringify(["mount"]))
    clearRecentSearches(storage)
    expect(readRecentSearches(storage)).toEqual([])
  })

  it("drops non-string entries and caps the list", () => {
    const storage = stubStorage(JSON.stringify([1, "  mount  ", null]))
    expect(readRecentSearches(storage)).toEqual(["mount"])
  })
})
