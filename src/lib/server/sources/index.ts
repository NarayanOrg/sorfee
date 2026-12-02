import type { SourceId } from "@/lib/constants"
import { rawProductSchema } from "@/lib/schemas"

import { searchAlibaba } from "./alibaba"
import { searchAliExpress } from "./aliexpress"
import { searchAmazon } from "./amazon"
import { searchTiktok } from "./tiktok"
import type { SourceSearch } from "./types"
import { searchXianyu } from "./xianyu"

const SEARCHERS: Record<SourceId, SourceSearch> = {
  tiktok: searchTiktok,
  aliexpress: searchAliExpress,
  alibaba: searchAlibaba,
  amazon: searchAmazon,
  xianyu: searchXianyu,
}

export async function runSource(
  source: SourceId,
  query: string,
  apiKey: string,
  signal?: AbortSignal,
) {
  const products = await SEARCHERS[source](query, apiKey, signal)
  return rawProductSchema.array().parse(products)
}
