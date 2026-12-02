import { useState } from "react"
import { ArrowUpRightIcon, ImageOffIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  SCORE_WEIGHTS,
  SIGNAL_LABELS,
  SOURCE_LABELS,
  type SignalKey,
} from "@/lib/constants"
import { formatCount, formatPrice, formatScore, safeUrl } from "@/lib/format"
import type { RankedProduct } from "@/lib/schemas"
import type { DisplayProduct } from "@/hooks/use-search"
import { MarginCalculator } from "./margin-calculator"
import { ScriptPanel } from "./script-panel"
import { VideosPanel } from "./videos-panel"

function isRanked(product: DisplayProduct): product is RankedProduct {
  return "signals" in product
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/30 p-2.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{value}</dd>
    </div>
  )
}

function SignalRow({
  signalKey,
  value,
}: {
  signalKey: SignalKey
  value: number | null
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">
          {SIGNAL_LABELS[signalKey]}
        </span>
        <span className="font-medium tabular-nums">
          {value === null ? "Unknown" : `${Math.round(value)}/100`}
        </span>
      </div>
      <Progress
        value={value ?? 0}
        className={value === null ? "mt-1 h-1 opacity-40" : "mt-1 h-1"}
        aria-hidden={value === null}
      />
    </div>
  )
}

function ProductDetailsBody({
  product,
  products,
}: {
  product: DisplayProduct
  products: DisplayProduct[]
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const ranked = isRanked(product) ? product : null
  const image = !imageFailed ? safeUrl(product.image) : null
  const external = safeUrl(product.url)
  const sales =
    product.metrics.sales !== null
      ? formatCount(product.metrics.sales)
      : product.metrics.sales7d !== null
        ? `${formatCount(product.metrics.sales7d)} recent`
        : "Unknown"

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b px-4 pr-14">
        <Badge variant="secondary">{SOURCE_LABELS[product.source]}</Badge>
        <span className="text-sm text-muted-foreground">Product details</span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <div className="space-y-4">
            <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border bg-muted lg:aspect-square">
              {image ? (
                <img
                  src={image}
                  alt={product.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="size-full object-contain"
                />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-1 text-muted-foreground">
                  <ImageOffIcon className="size-8" aria-hidden="true" />
                  <span className="text-xs">No product image</span>
                </div>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-2">
              <Stat label="Sales" value={sales} />
              <Stat
                label="Price"
                value={formatPrice(product.price, product.currency)}
              />
              <Stat
                label="Rating"
                value={
                  product.rating === null
                    ? "Unknown"
                    : product.rating.toFixed(1)
                }
              />
              <Stat
                label="Score"
                value={ranked ? `${formatScore(ranked.score)}/100` : "Ranking"}
              />
            </dl>

            <MarginCalculator product={product} products={products} />

            {external && (
              <Button variant="outline" className="w-full" asChild>
                <a
                  href={external}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                >
                  Open product
                  <ArrowUpRightIcon data-icon="inline-end" />
                </a>
              </Button>
            )}
          </div>

          <div className="min-w-0 space-y-4">
            <div>
              <DialogTitle className="text-lg leading-snug">
                {product.title}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Product details, opportunity signals, a generated script and
                reference videos.
              </DialogDescription>
              <p className="mt-1 text-2xl font-semibold">
                {formatPrice(product.price, product.currency)}
              </p>
            </div>

            <section className="rounded-lg border p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-medium">Opportunity signals</h3>
                  <p className="text-xs text-muted-foreground">
                    {ranked
                      ? `${Math.round(ranked.confidence)}% signal coverage. Unknown signals are excluded, not scored as zero.`
                      : "Signals appear when this product is ranked."}
                  </p>
                </div>
                <span className="text-2xl font-semibold tabular-nums">
                  {ranked ? formatScore(ranked.score) : "—"}
                </span>
              </div>

              {ranked && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {(Object.keys(SCORE_WEIGHTS) as SignalKey[]).map((key) => (
                    <SignalRow
                      key={key}
                      signalKey={key}
                      value={ranked.signals[key]}
                    />
                  ))}
                </div>
              )}
            </section>

            <Tabs defaultValue="script" className="gap-0">
              <TabsList className="grid w-full grid-cols-2 sm:w-auto sm:grid-cols-2">
                <TabsTrigger value="script">Script</TabsTrigger>
                <TabsTrigger value="videos">Videos</TabsTrigger>
              </TabsList>

              <TabsContent value="script" className="pt-4">
                {ranked ? (
                  <ScriptPanel product={ranked} />
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    The script unlocks when ranking finishes.
                  </p>
                )}
              </TabsContent>

              <TabsContent value="videos" className="pt-4">
                <VideosPanel product={product} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ProductDetailsDialog({
  product,
  products,
  onClose,
}: {
  product: DisplayProduct | null
  products: DisplayProduct[]
  onClose: () => void
}) {
  return (
    <Dialog
      open={Boolean(product)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="h-[94svh] w-[96vw] max-w-[96vw] gap-0 overflow-auto p-0 sm:max-w-[96vw]">
        {product && (
          <ProductDetailsBody
            key={product.id}
            product={product}
            products={products}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
