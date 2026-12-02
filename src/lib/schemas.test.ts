import { describe, expect, it } from "vitest"

import { searchRequestSchema } from "./schemas"

describe("searchRequestSchema", () => {
  it("accepts a source subset and a result limit", () => {
    const parsed = searchRequestSchema.safeParse({
      input: "espresso maker",
      sources: ["tiktok", "amazon"],
      limit: 20,
    })

    expect(parsed.success).toBe(true)
  })

  it("rejects an empty source list and an out-of-range limit", () => {
    expect(
      searchRequestSchema.safeParse({ input: "x", sources: [] }).success,
    ).toBe(false)
    expect(
      searchRequestSchema.safeParse({ input: "x", limit: 4 }).success,
    ).toBe(false)
    expect(
      searchRequestSchema.safeParse({ input: "x", limit: 21 }).success,
    ).toBe(false)
  })
})