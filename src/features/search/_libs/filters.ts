import type { DisplayProduct } from "@/hooks/use-search"
import { SOURCES, type SourceId } from "@/lib/constants"

export const PRICE_BANDS = [
  "all",
  "under-25",
  "25-50",
  "50-100",
  "over-100",
] as const

export type PriceBand = (typeof PRICE_BANDS)[number]

export const PRICE_BAND_LABELS: Record<PriceBand, string> = {
  all: "Any price",
  "under-25": "Under $25",
  "25-50": "$25 – $50",
  "50-100": "$50 – $100",
  "over-100": "$100+",
}

export const SORT_KEYS = [
  "score",
  "price-asc",
  "price-desc",
  "sales",
  "rating",
] as const

export type SortKey = (typeof SORT_KEYS)[number]

export const SORT_LABELS: Record<SortKey, string> = {
  score: "Opportunity score",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  sales: "Most sales",
  rating: "Highest rated",
}

export const RATING_FILTERS = [0, 4, 4.5] as const

export type ProductFilters = {
  source: SourceId | "all"
  price: PriceBand
  minRating: number
  sort: SortKey
}

export const DEFAULT_PRODUCT_FILTERS: ProductFilters = {
  source: "all",
  price: "all",
  minRating: 0,
  sort: "score",
}

export function isDefaultFilters(filters: ProductFilters): boolean {
  return (
    filters.source === "all" &&
    filters.price === "all" &&
    filters.minRating === 0 &&
    filters.sort === "score"
  )
}

function inPriceBand(price: number | null, band: PriceBand): boolean {
  if (band === "all") return true
  if (price === null) return false
  switch (band) {
    case "under-25":
      return price < 25
    case "25-50":
      return price >= 25 && price < 50
    case "50-100":
      return price >= 50 && price < 100
    case "over-100":
      return price >= 100
  }
}

function scoreOf(product: DisplayProduct): number | null {
  return "score" in product ? product.score : null
}

function salesOf(product: DisplayProduct): number | null {
  return product.metrics.sales ?? product.metrics.sales7d
}

function compareNullable(
  a: number | null,
  b: number | null,
  direction: 1 | -1,
): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return (a - b) * direction
}

function compare(a: DisplayProduct, b: DisplayProduct, sort: SortKey): number {
  switch (sort) {
    case "score":
      return compareNullable(scoreOf(a), scoreOf(b), -1)
    case "price-asc":
      return compareNullable(a.price, b.price, 1)
    case "price-desc":
      return compareNullable(a.price, b.price, -1)
    case "sales":
      return compareNullable(salesOf(a), salesOf(b), -1)
    case "rating":
      return compareNullable(a.rating, b.rating, -1)
  }
}

export function filterAndSortProducts(
  products: DisplayProduct[],
  filters: ProductFilters,
): DisplayProduct[] {
  return products
    .filter((product) => {
      if (filters.source !== "all" && product.source !== filters.source) {
        return false
      }
      if (!inPriceBand(product.price, filters.price)) return false
      if (
        filters.minRating > 0 &&
        (product.rating === null || product.rating < filters.minRating)
      ) {
        return false
      }
      return true
    })
    .sort((a, b) => compare(a, b, filters.sort))
}

export const FILTER_SOURCES: Array<SourceId | "all"> = ["all", ...SOURCES]
