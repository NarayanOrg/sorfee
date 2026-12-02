import { useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  FactoryIcon,
  GitCompareArrowsIcon,
  ImageOffIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  SCORE_WEIGHTS,
  SOURCE_LABELS,
  type SignalKey,
} from "@/lib/constants"
import {
  formatCount,
  formatPrice,
  formatScore,
  safeUrl,
} from "@/lib/format"
import type { DisplayProduct } from "@/hooks/use-search"

const SIGNAL_PHRASES: Record<SignalKey, string> = {
  demand: "Strong demand",
  momentum: "Momentum is climbing",
  saturation: "Room to enter",
  margin: "Healthy price headroom",
}

function metaLine(product: DisplayProduct): string {
  const sold =
    product.metrics.sales !== null
      ? `${formatCount(product.metrics.sales)} sold`
      : product.metrics.sales7d !== null
        ? `${formatCount(product.metrics.sales7d)} recent sales`
        : null
  const rating =
    product.rating !== null ? `★ ${product.rating.toFixed(1)}` : null

  return [sold, rating].filter(Boolean).join(" · ") || "No sales data yet"
}

function insightOf(product: DisplayProduct): string | null {
  if (!("signals" in product)) return null

  const entries = (Object.keys(SCORE_WEIGHTS) as SignalKey[])
    .map((key) => ({ key, value: product.signals[key] }))
    .filter(
      (entry): entry is { key: SignalKey; value: number } =>
        entry.value !== null,
    )
    .sort((a, b) => b.value - a.value)

  const top = entries.at(0)
  return top && top.value >= 55 ? SIGNAL_PHRASES[top.key] : null
}

export function ProductCard({
  product,
  onOpen,
  index,
  compareSelected,
  onToggleCompare,
}: {
  product: DisplayProduct
  onOpen: () => void
  index: number
  compareSelected: boolean
  onToggleCompare: () => void
}) {
  const reduceMotion = useReducedMotion()
  const [imageFailed, setImageFailed] = useState(false)
  const ranked = "signals" in product
  const image = !imageFailed ? safeUrl(product.image) : null
  const external = safeUrl(product.url)
  const insight = insightOf(product)

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.03, 0.2) }}
      whileHover={reduceMotion ? undefined : { y: -3 }}
      className="h-full"
    >
      <article className="group flex h-full flex-col rounded-[26px] bg-muted/50 p-2.5 ring-1 ring-foreground/5 transition-shadow duration-300 hover:shadow-[0_18px_40px_-28px_#00000066]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-muted">
          {image ? (
            <img
              src={image}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              width={480}
              height={360}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-1.5 text-muted-foreground">
              {product.source === "alibaba" ? (
                <FactoryIcon className="size-7" aria-hidden="true" />
              ) : (
                <ImageOffIcon className="size-7" aria-hidden="true" />
              )}
              <span className="text-[11px]">
                {product.source === "alibaba"
                  ? "Wholesale listing"
                  : "No product image"}
              </span>
            </div>
          )}

          <span className="absolute left-2.5 top-2.5 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-medium shadow-sm backdrop-blur">
            {SOURCE_LABELS[product.source]}
          </span>

          {ranked && product.score !== null && (
            <span className="absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-background/90 text-[11px] font-semibold tabular-nums shadow-sm backdrop-blur">
              {formatScore(product.score)}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col px-1.5 pt-3">
          <h3 className="line-clamp-2 text-base font-semibold leading-snug">
            <button
              type="button"
              onClick={onOpen}
              className="text-left outline-none hover:underline focus-visible:underline"
            >
              {product.title}
            </button>
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            {metaLine(product)}
          </p>

          {insight && (
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground/80">
              {insight}
            </p>
          )}

          <div className="mt-auto flex items-center justify-between gap-2 pt-4">
            <span className="rounded-full bg-background px-3 py-1.5 text-sm font-semibold shadow-sm">
              {formatPrice(product.price, product.currency)}
            </span>

            <div className="flex items-center gap-0.5">
              <Button
                variant={compareSelected ? "secondary" : "ghost"}
                size="icon-sm"
                onClick={onToggleCompare}
                aria-pressed={compareSelected}
                aria-label={
                  compareSelected
                    ? `Remove ${product.title} from comparison`
                    : `Add ${product.title} to comparison`
                }
              >
                <GitCompareArrowsIcon />
              </Button>
              {external && (
                <Button variant="ghost" size="icon-sm" asChild>
                  <a
                    href={external}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    aria-label={`Open ${product.title} on ${SOURCE_LABELS[product.source]}`}
                  >
                    <ArrowUpRightIcon />
                  </a>
                </Button>
              )}
              <Button size="sm" className="rounded-full" onClick={onOpen}>
                Details
                <ArrowRightIcon className="size-4" data-icon="inline-end" />
              </Button>
            </div>
          </div>
        </div>
      </article>
    </motion.div>
  )
}