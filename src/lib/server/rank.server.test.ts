import { describe, expect, it } from "vitest"

import type { RawProduct } from "@/lib/schemas"

import { buildSignals, rankProducts, scoreSignals } from "./rank.server"

function product(overrides: Partial<RawProduct> = {}): RawProduct {
  return {
    id: "amazon:B000",
    platformId: "B000",
    source: "amazon",
    title: "Test product",
    url: null,
    image: null,
    price: null,
    currency: null,
    rating: null,
    metrics: {
      sales: null,
      sales7d: null,
      creators: null,
      gmv7d: null,
      reviews: null,
    },
    ...overrides,
  }
}

describe("buildSignals", () => {
  it("keeps missing data null instead of zero", () => {
    expect(buildSignals(product())).toEqual({
      demand: null,
      momentum: null,
      saturation: null,
      margin: null,
    })
  })

  it("derives a margin signal from price", () => {
    const signals = buildSignals(product({ price: 50 }))
    expect(signals.margin).toBeGreaterThan(0)
    expect(signals.demand).toBeNull()
  })
})

describe("scoreSignals", () => {
  it("returns null and zero confidence when nothing is known", () => {
    expect(
      scoreSignals({
        demand: null,
        momentum: null,
        saturation: null,
        margin: null,
      }),
    ).toEqual({ score: null, confidence: 0 })
  })

  it("renormalizes weights over available signals", () => {
    const result = scoreSignals({
      demand: null,
      momentum: null,
      saturation: null,
      margin: 80,
    })

    expect(result.score).toBe(80)
    expect(result.confidence).toBe(25)
  })
})

describe("rankProducts", () => {
  it("sorts known scores first and caps the result count", () => {
    const ranked = rankProducts([
      product({ id: "a", platformId: "a" }),
      product({ id: "b", platformId: "b", price: 100 }),
      product({ id: "c", platformId: "c", price: 10 }),
    ])

    expect(ranked[0]?.id).toBe("b")
    expect(ranked[0]?.score).not.toBeNull()
    expect(ranked.at(-1)?.id).toBe("a")
  })

  it("respects a custom result limit", () => {
    const ranked = rankProducts(
      [
        product({ id: "a", platformId: "a" }),
        product({ id: "b", platformId: "b", price: 100 }),
        product({ id: "c", platformId: "c", price: 10 }),
        product({ id: "d", platformId: "d", price: 50 }),
      ],
      2,
    )

    expect(ranked).toHaveLength(2)
  })
})
