import { aisaRequest } from "@/lib/server/aisa.server"
import { parsePrice, readArray, readRecord, readString } from "@/lib/parse"
import type { RawProduct } from "@/lib/schemas"

import { dedupe, makeProduct } from "./common"
import type { SourceSearch } from "./types"

function toProduct(entry: unknown): RawProduct | null {
  const item = readRecord(entry)
  if (!item) return null

  return makeProduct({
    source: "alibaba",
    platformId: item.id,
    title: item.title,
    url: item.url,
    currency: readString(item.display_currency, 8) ?? "USD",
    price: parsePrice(item.display_price),
  })
}

export function parseAlibabaProducts(payload: unknown): RawProduct[] {
  const root = readRecord(payload) ?? {}
  const data = readRecord(root.data) ?? root

  return dedupe(
    readArray(data.records)
      .map(toProduct)
      .filter((product): product is RawProduct => Boolean(product)),
  )
}

export const searchAlibaba: SourceSearch = async (query, apiKey, signal) => {
  const payload = await aisaRequest("/apis/v1/alibaba/retail/search", {
    method: "POST",
    apiKey,
    body: JSON.stringify({ query }),
    signal,
  })

  return parseAlibabaProducts(payload)
}