import { aisaRequest } from "@/lib/server/aisa.server"
import {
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

function toProduct(entry: unknown): RawProduct | null {
  const item = readRecord(entry)
  if (!item) return null

  return makeProduct({
    source: "amazon",
    platformId: item.asin,
    title: firstString(item.product_title, item.title),
    url: firstString(item.product_url, item.url),
    image: firstString(item.product_photo, item.product_image, item.image),
    price: firstNumber(
      parsePrice(item.product_price),
      parsePrice(item.product_minimum_offer_price),
      parsePrice(item.price),
    ),
    currency: firstString(item.currency, item.price_currency),
    rating: firstNumber(
      item.product_rating,
      item.product_star_rating,
      item.rating,
    ),
    sales7d: firstCount(item.sales_volume, item.sales),
    reviews: firstCount(item.product_num_ratings, item.reviews),
  })
}

export const searchAmazon: SourceSearch = async (query, apiKey, signal) => {
  const payload = await aisaRequest("/apis/v1/amazon/search-products", {
    method: "POST",
    apiKey,
    body: JSON.stringify({
      keyword: query,
      country: "US",
      page: 1,
      sort_by: "BEST_SELLERS",
      deals_and_discounts: "NONE",
      is_prime: false,
      product_condition: "ALL",
    }),
    signal,
  })

  const data = readRecord(readRecord(payload)?.data)

  return dedupe(
    readArray(data?.products)
      .map(toProduct)
      .filter((product): product is RawProduct => Boolean(product)),
  )
}
