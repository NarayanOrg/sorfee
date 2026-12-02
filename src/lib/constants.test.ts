import { describe, expect, it } from "vitest"

import { SOURCES, estimateSearchCost } from "./constants"

describe("estimateSearchCost", () => {
  it("scales with the selected sources and rounds up to a cent", () => {
    expect(estimateSearchCost(SOURCES)).toBe(0.09)
    expect(estimateSearchCost(["tiktok"])).toBe(0.03)
    expect(estimateSearchCost(["alibaba"])).toBe(0.01)
    expect(estimateSearchCost(["tiktok", "aliexpress", "amazon"])).toBe(0.06)
  })
})