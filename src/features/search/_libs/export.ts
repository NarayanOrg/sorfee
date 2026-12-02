import { SOURCE_LABELS } from "@/lib/constants"
import {
  escapeMarkdown,
  formatCount,
  formatPrice,
  formatScore,
  safeUrl,
} from "@/lib/format"
import type { RankedProduct } from "@/lib/schemas"
import type { DisplayProduct } from "@/hooks/use-search"

function isRanked(product: DisplayProduct): product is RankedProduct {
  return "signals" in product
}

function signalLine(product: DisplayProduct): string | null {
  if (!isRanked(product)) return null
  const parts = Object.entries(product.signals)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => `${key} ${Math.round(value as number)}`)
  return parts.length > 0 ? parts.join(" · ") : null
}

export function toMarkdown(
  query: string | null,
  products: DisplayProduct[],
): string {
  const lines = [
    "# Sorfee product research",
    "",
    `Query: **${escapeMarkdown(query || "Untitled search")}**`,
    `Results: ${products.length}`,
    "",
  ]

  products.forEach((product, index) => {
    lines.push(`## ${index + 1}. ${escapeMarkdown(product.title)}`)
    lines.push("")
    lines.push(`- Source: ${SOURCE_LABELS[product.source]}`)
    lines.push(`- Price: ${formatPrice(product.price, product.currency)}`)
    lines.push(
      `- Sales: ${
        product.metrics.sales !== null
          ? formatCount(product.metrics.sales)
          : product.metrics.sales7d !== null
            ? `${formatCount(product.metrics.sales7d)} recent`
            : "Unknown"
      }`,
    )
    lines.push(
      `- Opportunity score: ${
        isRanked(product) ? `${formatScore(product.score)}/100` : "Not ranked"
      }`,
    )

    const signals = signalLine(product)
    if (signals) lines.push(`- Signals: ${signals}`)

    const url = safeUrl(product.url)
    if (url) lines.push(`- Link: ${url}`)
    lines.push("")
  })

  return lines.join("\n")
}

export function toJson(
  query: string | null,
  products: DisplayProduct[],
): string {
  return JSON.stringify(
    {
      query,
      count: products.length,
      products,
    },
    null,
    2,
  )
}

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "results"
  )
}

export function downloadFile(
  filename: string,
  content: string,
  type: string,
): void {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
