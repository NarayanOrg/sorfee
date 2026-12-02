import { aisaRequest, errorMessage } from "@/lib/server/aisa.server"
import {
  parsePrice,
  readArray,
  readFieldNumber,
  readFieldString,
  readNumber,
  readRecord,
  unwrapField,
} from "@/lib/parse"
import { TIKTOK_COUNTRY } from "@/lib/constants"
import type { RawProduct } from "@/lib/schemas"

import { dedupe, makeProduct } from "./common"
import type { SourceSearch } from "./types"

const LISTING_FIELDS = [
  "title",
  "url",
  "image.cover_url",
  "metrics.sales_count",
  "metrics.sales_count_7d",
  "metrics.gmv_7d",
  "metrics.creator_count",
  "rating.score",
  "rating.count",
].join(",")

function listingItems(payload: unknown): unknown[] {
  const root = readRecord(payload)
  return readArray(root?.items ?? readRecord(root?.data)?.items)
}

function searchItems(payload: unknown): unknown[] {
  return readArray(readRecord(readRecord(payload)?.data)?.products)
}

function listingProduct(item: unknown): RawProduct | null {
  const record = readRecord(item)
  if (!record) return null

  const fields = readRecord(record.fields) ?? {}
  return makeProduct({
    source: "tiktok",
    platformId: record.id,
    title: readFieldString(fields.title),
    url: readFieldString(fields.url),
    image: readFieldString(fields["image.cover_url"]),
    sales: readFieldNumber(fields["metrics.sales_count"]),
    sales7d: readFieldNumber(fields["metrics.sales_count_7d"]),
    creators: readFieldNumber(fields["metrics.creator_count"]),
    gmv7d: readFieldNumber(fields["metrics.gmv_7d"]),
    rating: readFieldNumber(fields["rating.score"]),
    reviews: readFieldNumber(fields["rating.count"]),
  })
}

function searchProduct(item: unknown): RawProduct | null {
  const record = readRecord(item)
  if (!record) return null

  const priceRecord = readRecord(unwrapField(record.price))
  const imageRecord = readRecord(record.image)

  return makeProduct({
    source: "tiktok",
    platformId: record.id,
    title: record.title,
    url: record.url,
    image: record.imageUrl ?? imageRecord?.url,
    price:
      parsePrice(record.price) ??
      readNumber(priceRecord?.amount) ??
      readNumber(priceRecord?.price) ??
      readNumber(priceRecord?.value),
    currency: priceRecord?.currencyCode ?? record.currency,
    sales: readNumber(record.salesCount),
    rating: readNumber(record.rating),
  })
}

export const searchTiktok: SourceSearch = async (query, apiKey, signal) => {
  const params = new URLSearchParams({
    country: TIKTOK_COUNTRY,
    q: query,
    page_size: "5",
    fields: LISTING_FIELDS,
  })

  const searchParams = new URLSearchParams({
    query,
    region: TIKTOK_COUNTRY,
  })

  const [listings, search] = await Promise.allSettled([
    aisaRequest(`/apis/v1/commerce/tiktok-shop/listings?${params}`, {
      apiKey,
      signal,
    }),
    aisaRequest(`/apis/v1/tiktok/shop/products/search?${searchParams}`, {
      apiKey,
      signal,
    }),
  ])

  if (listings.status === "rejected" && search.status === "rejected") {
    throw new Error(errorMessage(listings.reason))
  }

  const listingProducts = listings.status === "fulfilled"
    ? listingItems(listings.value)
        .map(listingProduct)
        .filter((product): product is RawProduct => Boolean(product))
    : []

  const searchProducts = search.status === "fulfilled"
    ? searchItems(search.value)
        .map(searchProduct)
        .filter((product): product is RawProduct => Boolean(product))
    : []

  const searchById = new Map(
    searchProducts.map((product) => [product.platformId, product]),
  )

  const merged = listingProducts.map((product) => {
    const extra = searchById.get(product.platformId)
    if (!extra) return product
    searchById.delete(product.platformId)
    return {
      ...product,
      image: product.image ?? extra.image,
      url: product.url ?? extra.url,
      price: product.price ?? extra.price,
      currency: product.currency ?? extra.currency,
    }
  })

  return dedupe([
    ...merged,
    ...searchProducts.filter((product) => searchById.has(product.platformId)),
  ])
}
