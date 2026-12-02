import { aisaRequest } from "@/lib/server/aisa.server"
import {
  deepGet,
  firstCount,
  firstNumber,
  firstString,
  parsePrice,
  readArray,
  readRecord,
} from "@/lib/parse"
import type { RawProduct } from "@/lib/schemas"

import { dedupe, makeProduct } from "./common"
import type { SourceSearch } from "./types"

function resultItems(payload: unknown): unknown[] {
  const result = deepGet(payload, "data.result.resultList")
  return readArray(result)
}

function toProduct(entry: unknown): RawProduct | null {
  const item = readRecord(readRecord(entry)?.item)
  if (!item) return null

  return makeProduct({
    source: "aliexpress",
    platformId: item.itemId,
    title: item.title,
    url: item.itemUrl,
    image: firstString(
      item.image,
      item.imageUrl,
      readArray(item.images)[0],
    ),
    price: firstNumber(
      parsePrice(deepGet(item, "sku.def.promotionPrice")),
      parsePrice(deepGet(item, "sku.def.salePrice")),
      parsePrice(item.price),
    ),
    currency: firstString(
      deepGet(item, "sku.def.currencyCode"),
      item.currency,
      "USD",
    ),
    rating: firstNumber(item.evaluateRate, item.averageStar, item.starRating),
    sales: firstCount(item.sales, item.tradeDesc, item.lastestVolume),
    reviews: firstCount(item.reviewCount, item.evaluateCount),
  })
}

export const searchAliExpress: SourceSearch = async (query, apiKey, signal) => {
  const payload = await aisaRequest("/apis/v1/aliexpress/search-products", {
    method: "POST",
    apiKey,
    body: JSON.stringify({
      query,
      page: "1",
      sort: "salesDesc",
      currency: "USD",
    }),
    signal,
  })

  return dedupe(
    resultItems(payload)
      .map(toProduct)
      .filter((product): product is RawProduct => Boolean(product)),
  )
}
