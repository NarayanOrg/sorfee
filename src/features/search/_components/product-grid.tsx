import type { DisplayProduct } from "@/hooks/use-search"

import { ProductCard } from "./product-card"

export function ProductGrid({
  products,
  onOpen,
  compareIds,
  onToggleCompare,
}: {
  products: DisplayProduct[]
  onOpen: (id: string) => void
  compareIds: string[]
  onToggleCompare: (id: string) => void
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          index={index}
          onOpen={() => onOpen(product.id)}
          compareSelected={compareIds.includes(product.id)}
          onToggleCompare={() => onToggleCompare(product.id)}
        />
      ))}
    </div>
  )
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10"
        >
          <div className="aspect-[4/3] animate-pulse bg-muted" />
          <div className="space-y-3 p-4">
            <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
            <div className="h-4 w-3/5 animate-pulse rounded bg-muted" />
            <div className="h-3 w-2/5 animate-pulse rounded bg-muted" />
            <div className="h-1.5 w-24 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  )
}
