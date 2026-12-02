import {
  MAX_RESULTS,
  SCORE_WEIGHTS,
  type SignalKey,
} from "@/lib/constants"
import { clamp } from "@/lib/parse"
import type {
  RawProduct,
  RankedProduct,
  Signals,
} from "@/lib/schemas"

function logScore(value: number, ceiling: number): number {
  if (value <= 0) return 0
  return clamp((Math.log10(1 + value) / Math.log10(1 + ceiling)) * 100, 0, 100)
}

function round(value: number): number {
  return Math.round(value * 10) / 10
}

export function buildSignals(product: RawProduct): Signals {
  const { sales, sales7d, creators } = product.metrics

  const demand =
    sales7d !== null
      ? logScore(sales7d, 5_000)
      : sales !== null
        ? logScore(sales, 100_000)
        : null

  const momentum =
    sales7d !== null && sales !== null && sales > 0
      ? clamp((sales7d / sales / 0.5) * 100, 0, 100)
      : null

  const saturation =
    creators !== null ? 100 - logScore(creators, 5_000) : null

  const margin =
    product.price !== null ? logScore(product.price, 200) : null

  return {
    demand: demand === null ? null : round(demand),
    momentum: momentum === null ? null : round(momentum),
    saturation: saturation === null ? null : round(saturation),
    margin: margin === null ? null : round(margin),
  }
}

export function scoreSignals(signals: Signals): {
  score: number | null
  confidence: number
} {
  const keys = Object.keys(SCORE_WEIGHTS) as SignalKey[]
  const available = keys.filter((key) => signals[key] !== null)

  const confidence = round((available.length / keys.length) * 100)

  if (available.length === 0) return { score: null, confidence }

  const totalWeight = available.reduce(
    (sum, key) => sum + SCORE_WEIGHTS[key],
    0,
  )
  const weighted = available.reduce(
    (sum, key) => sum + (signals[key] ?? 0) * SCORE_WEIGHTS[key],
    0,
  )

  return { score: round(weighted / totalWeight), confidence }
}

export function rankProducts(
  products: RawProduct[],
  limit = MAX_RESULTS,
): RankedProduct[] {
  return products
    .map((product) => {
      const signals = buildSignals(product)
      const { score, confidence } = scoreSignals(signals)
      return { ...product, signals, score, confidence }
    })
    .sort((a, b) => {
      if (a.score === null && b.score === null) {
        return (b.metrics.sales ?? 0) - (a.metrics.sales ?? 0)
      }
      if (a.score === null) return 1
      if (b.score === null) return -1
      if (b.score !== a.score) return b.score - a.score
      return b.confidence - a.confidence
    })
    .slice(0, limit)
}
