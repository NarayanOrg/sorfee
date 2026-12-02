import { useState } from "react"
import { GitCompareArrowsIcon, ImageOffIcon, XIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  SCORE_WEIGHTS,
  SIGNAL_LABELS,
  SOURCE_LABELS,
  COMPARE_LIMIT,
  type SignalKey,
} from "@/lib/constants"
import { formatCount, formatPrice, formatScore, safeUrl } from "@/lib/format"
import type { DisplayProduct } from "@/hooks/use-search"

const ROWS: Array<{
  label: string
  read: (product: DisplayProduct) => string
}> = [
  { label: "Source", read: (p) => SOURCE_LABELS[p.source] },
  { label: "Price", read: (p) => formatPrice(p.price, p.currency) },
  {
    label: "Sales",
    read: (p) =>
      p.metrics.sales !== null
        ? formatCount(p.metrics.sales)
        : formatCount(p.metrics.sales7d),
  },
  {
    label: "Rating",
    read: (p) => (p.rating === null ? "Unknown" : p.rating.toFixed(1)),
  },
  {
    label: "Score",
    read: (p) =>
      "score" in p && p.score !== null
        ? `${formatScore(p.score)}/100`
        : "Unknown",
  },
  ...(Object.keys(SCORE_WEIGHTS) as SignalKey[]).map((key) => ({
    label: SIGNAL_LABELS[key],
    read: (p: DisplayProduct) =>
      "signals" in p && p.signals[key] !== null
        ? `${Math.round(p.signals[key])}/100`
        : "Unknown",
  })),
]

function CompareTable({ products }: { products: DisplayProduct[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[32rem] border-collapse text-sm">
        <thead>
          <tr>
            <th className="w-28 p-2 text-left text-xs font-medium text-muted-foreground">
              Product
            </th>
            {products.map((product) => {
              const image = safeUrl(product.image)
              return (
                <th
                  key={product.id}
                  className="min-w-40 p-2 text-left align-top font-normal"
                >
                  <span className="flex h-20 items-center justify-center overflow-hidden rounded-md bg-muted">
                    {image ? (
                      <img
                        src={image}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="size-full object-contain"
                      />
                    ) : (
                      <ImageOffIcon
                        className="size-5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <span className="mt-2 line-clamp-3 block text-sm leading-snug">
                    {product.title}
                  </span>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.label} className="border-t">
              <th
                scope="row"
                className="p-2 text-left text-xs font-normal text-muted-foreground"
              >
                {row.label}
              </th>
              {products.map((product) => (
                <td key={product.id} className="p-2 tabular-nums">
                  {row.read(product)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function CompareBar({
  products,
  onRemove,
  onClear,
}: {
  products: DisplayProduct[]
  onRemove: (id: string) => void
  onClear: () => void
}) {
  const [open, setOpen] = useState(false)

  if (products.length === 0) return null

  return (
    <>
      <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 print:hidden">
        <div className="flex max-w-full flex-wrap items-center gap-2 rounded-xl border bg-background/95 p-2 shadow-lg backdrop-blur">
          <Badge variant="secondary" className="gap-1">
            <GitCompareArrowsIcon className="size-3" aria-hidden="true" />
            {products.length} of {COMPARE_LIMIT}
          </Badge>

          <div className="flex max-w-[50vw] flex-wrap items-center gap-1">
            {products.map((product) => (
              <span
                key={product.id}
                className="inline-flex max-w-40 items-center gap-1 rounded-md border bg-muted/40 px-1.5 py-0.5 text-xs"
              >
                <span className="truncate">{product.title}</span>
                <button
                  type="button"
                  onClick={() => onRemove(product.id)}
                  aria-label={`Remove ${product.title}`}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <XIcon className="size-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>

          <Button variant="ghost" size="xs" onClick={onClear}>
            Clear
          </Button>
          <Button size="sm" onClick={() => setOpen(true)}>
            Compare
          </Button>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90svh] w-[96vw] max-w-6xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Compare products</DialogTitle>
            <DialogDescription>
              Signals come from live search data. Unknown values are shown as
              unknown, not zero.
            </DialogDescription>
          </DialogHeader>
          <CompareTable products={products} />
        </DialogContent>
      </Dialog>
    </>
  )
}
