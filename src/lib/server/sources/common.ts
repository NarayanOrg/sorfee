import { readString } from "@/lib/parse"
import type { RawProduct } from "@/lib/schemas"
import type { SourceId } from "@/lib/constants"

type ProductInput = {
  source: SourceId
  platformId: unknown
  title: unknown
  url?: unknown
  image?: unknown
  price?: number | null
  currency?: unknown
  rating?: number | null
  sales?: number | null
  sales7d?: number | null
  creators?: number | null
  gmv7d?: number | null
  reviews?: number | null
}

export function makeProduct(input: ProductInput): RawProduct | null {
  const title = readString(input.title, 500)
  const platformId = readString(input.platformId, 120)
  if (!title || !platformId) return null

  return {
    id: `${input.source}:${platformId}`,
    platformId,
    source: input.source,
    title,
    url: readString(input.url, 2000),
    image: readString(input.image, 2000),
    price: input.price ?? null,
    currency: readString(input.currency, 8)?.toUpperCase() ?? null,
    rating: input.rating ?? null,
    metrics: {
      sales: input.sales ?? null,
      sales7d: input.sales7d ?? null,
      creators: input.creators ?? null,
      gmv7d: input.gmv7d ?? null,
      reviews: input.reviews ?? null,
    },
  }
}

export function dedupe(products: RawProduct[]): RawProduct[] {
  const seen = new Set<string>()
  const unique: RawProduct[] = []

  for (const product of products) {
    if (seen.has(product.id)) continue
    seen.add(product.id)
    unique.push(product)
  }

  return unique
}
