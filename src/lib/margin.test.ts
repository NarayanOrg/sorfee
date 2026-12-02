import { describe, expect, it } from "vitest"

import { computeMargin } from "./margin"

describe("computeMargin", () => {
  it("subtracts cost, shipping and the platform fee", () => {
    expect(
      computeMargin({ cost: 10, sell: 40, feePercent: 10, shipping: 5 }),
    ).toEqual({ fees: 4, profit: 21, marginPercent: 52.5 })
  })

  it("returns unknown values when an input is missing or invalid", () => {
    expect(
      computeMargin({ cost: null, sell: 40, feePercent: 10, shipping: 0 }),
    ).toEqual({ fees: null, profit: null, marginPercent: null })
    expect(
      computeMargin({ cost: 10, sell: 0, feePercent: 10, shipping: 0 }),
    ).toEqual({ fees: null, profit: null, marginPercent: null })
  })
})
