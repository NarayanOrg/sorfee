import { useState } from "react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { computeMargin } from "@/lib/margin"
import { formatPrice } from "@/lib/format"
import type { DisplayProduct } from "@/hooks/use-search"

function numberOrNull(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

function cheapestOtherSource(
  product: DisplayProduct,
  products: DisplayProduct[],
): number | null {
  const prices = products
    .filter(
      (item) => item.source !== product.source && item.price !== null,
    )
    .map((item) => item.price)
    .filter((price): price is number => price !== null)

  return prices.length > 0 ? Math.min(...prices) : null
}

export function MarginCalculator({
  product,
  products,
}: {
  product: DisplayProduct
  products: DisplayProduct[]
}) {
  const [cost, setCost] = useState(() => {
    const value = cheapestOtherSource(product, products)
    return value === null ? "" : String(value)
  })
  const [sell, setSell] = useState(
    product.price === null ? "" : String(product.price),
  )
  const [feePercent, setFeePercent] = useState("10")
  const [shipping, setShipping] = useState("0")

  const result = computeMargin({
    cost: numberOrNull(cost),
    sell: numberOrNull(sell),
    feePercent: numberOrNull(feePercent),
    shipping: numberOrNull(shipping),
  })

  return (
    <section className="rounded-lg border p-3">
      <h3 className="text-sm font-medium">Margin calculator</h3>
      <p className="text-xs text-muted-foreground">
        Cost starts at the cheapest price from another source. Add shipping and
        the platform fee to estimate profit.
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="margin-cost" className="text-xs text-muted-foreground">
            Cost
          </Label>
          <Input
            id="margin-cost"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={cost}
            onChange={(event) => setCost(event.target.value)}
            className="h-8"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="margin-sell" className="text-xs text-muted-foreground">
            Sell price
          </Label>
          <Input
            id="margin-sell"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={sell}
            onChange={(event) => setSell(event.target.value)}
            className="h-8"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="margin-fee" className="text-xs text-muted-foreground">
            Platform fee %
          </Label>
          <Input
            id="margin-fee"
            type="number"
            min="0"
            max="100"
            step="0.1"
            inputMode="decimal"
            value={feePercent}
            onChange={(event) => setFeePercent(event.target.value)}
            className="h-8"
          />
        </div>
        <div className="space-y-1">
          <Label
            htmlFor="margin-shipping"
            className="text-xs text-muted-foreground"
          >
            Shipping
          </Label>
          <Input
            id="margin-shipping"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={shipping}
            onChange={(event) => setShipping(event.target.value)}
            className="h-8"
          />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-md bg-muted/40 p-2">
          <p className="text-xs text-muted-foreground">Profit per sale</p>
          <p className="text-sm font-medium tabular-nums">
            {result.profit === null
              ? "Unknown"
              : formatPrice(result.profit, product.currency)}
          </p>
        </div>
        <div className="rounded-md bg-muted/40 p-2">
          <p className="text-xs text-muted-foreground">Margin</p>
          <p className="text-sm font-medium tabular-nums">
            {result.marginPercent === null
              ? "Unknown"
              : `${result.marginPercent.toFixed(1)}%`}
          </p>
        </div>
      </div>
    </section>
  )
}
