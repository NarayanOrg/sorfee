import { describe, expect, it } from "vitest"

import type { RankedProduct } from "@/lib/schemas"
import {
  DEFAULT_PRODUCT_FILTERS,
  filterAndSortProducts,
} from "./filters"

function ranked(
  id: string,
  price: number | null,
  rating: number | null,
  sales: number | null,
  score: number | null,
): RankedProduct {
  return {
    id,
    platformId: id,
    source: "amazon",
    title: id,
    url: null,
    image: null,
    price,
    currency: "USD",
    rating,
    metrics: {
      sales,
      sales7d: null,
      creators: null,
      gmv7d: null,
      reviews: null,
    },
    score,
    confidence: 100,
    signals: { demand: null, momentum: null, saturation: null, margin: null },
  }
}

const products = [
  ranked("a", 19.99, 4.6, 500, 70),
  ranked("b", 25, 4.0, 900, 90),
  ranked("c", 49.99, null, null, null),
  ranked("d", 50, 4.8, 1200, 80),
]

describe("filterAndSortProducts", () => {
  it("keeps the price band boundaries and drops unknown prices", () => {
    const visible = filterAndSortProducts(products, {
      ...DEFAULT_PRODUCT_FILTERS,
      price: "25-50",
    })

    expect(visible.map((product) => product.id)).toEqual(["b", "c"])
  })

  it("filters by rating and puts unknown values last when sorting", () => {
    const byRating = filterAndSortProducts(products, {
      ...DEFAULT_PRODUCT_FILTERS,
      minRating: 4.5,
    })
    expect(byRating.map((product) => product.id)).toEqual(["d", "a"])

    const byScore = filterAndSortProducts(products, DEFAULT_PRODUCT_FILTERS)
    expect(byScore.map((product) => product.id)).toEqual(["b", "d", "a", "c"])
  })

  it("sorts by price and sales", () => {
    expect(
      filterAndSortProducts(products, {
        ...DEFAULT_PRODUCT_FILTERS,
        sort: "price-asc",
      }).map((product) => product.id),
    ).toEqual(["a", "b", "c", "d"])

    expect(
      filterAndSortProducts(products, {
        ...DEFAULT_PRODUCT_FILTERS,
        sort: "sales",
      }).map((product) => product.id),
    ).toEqual(["d", "b", "a", "c"])
  })
})
