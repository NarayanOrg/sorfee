import {
  DEFAULT_RESULTS,
  estimateSearchCost,
  MAX_RESULTS,
  MIN_RESULTS,
  SOURCES,
  type SourceId,
} from "@/lib/constants"
import { errorMessage } from "@/lib/server/aisa.server"
import { resolveSearchInput } from "@/lib/server/link.server"
import { rankProducts } from "@/lib/server/rank.server"
import { runSource } from "@/lib/server/sources"
import type { RawProduct, SearchEvent } from "@/lib/schemas"

type Settled =
  | { ok: true; source: SourceId; products: RawProduct[] }
  | { ok: false; source: SourceId; error: string }

export async function* runSearch(
  input: string,
  apiKey: string,
  selectedSources: readonly SourceId[] = SOURCES,
  limit = DEFAULT_RESULTS,
  signal?: AbortSignal,
): AsyncGenerator<SearchEvent> {
  const sources = [
    ...new Set(selectedSources.length > 0 ? selectedSources : SOURCES),
  ]
  const resultLimit = Math.min(
    MAX_RESULTS,
    Math.max(MIN_RESULTS, Math.round(limit)),
  )

  yield { type: "status", message: "Reading your input" }

  let resolved: Awaited<ReturnType<typeof resolveSearchInput>>
  try {
    resolved = await resolveSearchInput(input, signal)
  } catch (error) {
    yield { type: "error", message: errorMessage(error) }
    return
  }

  yield {
    type: "meta",
    query: resolved.query,
    note: resolved.note,
    estimatedCost: estimateSearchCost(sources),
    sources,
  }

  const queue: Settled[] = []
  let wake: (() => void) | null = null
  let processed = 0

  for (const source of sources) {
    yield { type: "source_start", source }

    runSource(source, resolved.query, apiKey, signal)
      .then((products) => queue.push({ ok: true, source, products }))
      .catch((error: unknown) =>
        queue.push({ ok: false, source, error: errorMessage(error) }),
      )
      .finally(() => {
        wake?.()
        wake = null
      })
  }

  const collected: RawProduct[] = []

  while (processed < sources.length) {
    if (queue.length === 0) {
      await new Promise<void>((resolve) => {
        wake = resolve
      })
    }

    while (queue.length > 0) {
      const item = queue.shift()
      if (!item) break
      processed += 1

      if (!item.ok) {
        yield { type: "source_error", source: item.source, message: item.error }
        continue
      }

      const products = item.products.slice(0, resultLimit)
      collected.push(...products)
      yield { type: "source_products", source: item.source, products }
      yield {
        type: "source_done",
        source: item.source,
        count: products.length,
      }
    }
  }

  yield { type: "ranked", products: rankProducts(collected, resultLimit) }
  yield { type: "done" }
}
