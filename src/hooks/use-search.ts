import { SOURCES } from "@/lib/constants"
import type { RawProduct, RankedProduct } from "@/lib/schemas"
import { useSearchStore } from "@/stores/search-store"

export type DisplayProduct = RawProduct | RankedProduct

export function useSearch() {
  const state = useSearchStore()

  const displayProducts: DisplayProduct[] =
    state.ranked.length > 0
      ? state.ranked
      : SOURCES.flatMap((source) => state.productsBySource[source])

  return {
    ...state,
    displayProducts,
    isRanked: state.ranked.length > 0,
  }
}
