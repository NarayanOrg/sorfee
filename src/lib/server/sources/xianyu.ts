import { aisaRequest } from "@/lib/server/aisa.server"
import {
  deepGet,
  firstCount,
  firstNumber,
  firstString,
  parsePrice,
  readArray,
  readRecord,
  readString,
} from "@/lib/parse"
import type { RawProduct } from "@/lib/schemas"

import { dedupe, makeProduct } from "./common"
import type { SourceSearch } from "./types"

function idFromUrl(value: string | null): string | null {
  if (!value) return null
  try {
    return new URL(value).searchParams.get("id")
  } catch {
    return value.match(/[?&]id=([^&]+)/)?.[1] ?? null
  }
}

function priceFromUnknown(value: unknown): number | null {
  if (typeof value === "number" || typeof value === "string") {
    return parsePrice(value)
  }

  if (Array.isArray(value)) {
    const text = value
      .map((part) => {
        if (typeof part === "string" || typeof part === "number") {
          return String(part)
        }
        const record = readRecord(part)
        return record
          ? [record.text, record.value, record.price].filter(Boolean).join("")
          : ""
      })
      .join(" ")
    return parsePrice(text)
  }

  const record = readRecord(value)
  if (!record) return null

  return firstNumber(
    parsePrice(record.text),
    parsePrice(record.price),
    record.amount,
    record.value,
  )
}

function items(payload: unknown): unknown[] {
  return readArray(deepGet(payload, "data.resultList"))
}

function toProduct(entry: unknown): RawProduct | null {
  const main = readRecord(deepGet(entry, "data.item.main"))
  const content = readRecord(main?.exContent)
  if (!main || !content) return null

  const targetUrl = readString(main.targetUrl)
  const platformId =
    firstString(
      content.itemId,
      content.itemIdStr,
      content.id,
      deepGet(main, "clickParam.args.itemId"),
      idFromUrl(targetUrl),
    ) ?? null

  const price =
    firstNumber(
      priceFromUnknown(content.soldPrice),
      priceFromUnknown(content.price),
      priceFromUnknown(content.priceText),
      priceFromUnknown(content.priceYuan),
      content.priceFen !== undefined && typeof content.priceFen === "number"
        ? content.priceFen / 100
        : null,
    ) ?? null

  const webUrl =
    targetUrl && /^https?:\/\//i.test(targetUrl)
      ? targetUrl
      : platformId
        ? `https://www.goofish.com/item?id=${platformId}`
        : null

  return makeProduct({
    source: "xianyu",
    platformId,
    title: firstString(
      content.title,
      content.itemTitle,
      content.itemName,
      content.desc,
    ),
    url: webUrl,
    image: firstString(
      content.picUrl,
      content.picUrlFull,
      content.imageUrl,
      readArray(content.images)[0],
    ),
    price,
    currency: firstString(content.currencySymbol, "CNY"),
    sales: firstCount(
      content.soldCnt,
      content.soldCount30Day,
      content.orderCount30Day,
      content.wantCnt,
    ),
  })
}

export const searchXianyu: SourceSearch = async (query, apiKey, signal) => {
  const payload = await aisaRequest("/apis/v1/xianyu/search-item-list", {
    method: "POST",
    apiKey,
    body: JSON.stringify({ keyword: query, page: "1" }),
    signal,
  })

  return dedupe(
    items(payload)
      .map(toProduct)
      .filter((product): product is RawProduct => Boolean(product)),
  )
}
