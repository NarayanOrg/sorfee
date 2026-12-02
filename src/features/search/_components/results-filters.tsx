import { RotateCcwIcon, SlidersHorizontalIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  FILTER_SOURCES,
  PRICE_BANDS,
  PRICE_BAND_LABELS,
  RATING_FILTERS,
  SORT_KEYS,
  SORT_LABELS,
  isDefaultFilters,
  type ProductFilters,
} from "../_libs/filters"
import { SOURCE_LABELS, type SourceId } from "@/lib/constants"

export function ResultsFilters({
  value,
  onChange,
}: {
  value: ProductFilters
  onChange: (next: ProductFilters) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SlidersHorizontalIcon
        className="size-4 text-muted-foreground"
        aria-hidden="true"
      />

      <Select
        value={value.source}
        onValueChange={(next) =>
          onChange({ ...value, source: next as SourceId | "all" })
        }
      >
        <SelectTrigger size="sm" aria-label="Filter by source">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {FILTER_SOURCES.map((source) => (
            <SelectItem key={source} value={source}>
              {source === "all" ? "All sources" : SOURCE_LABELS[source]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={value.price}
        onValueChange={(next) =>
          onChange({ ...value, price: next as ProductFilters["price"] })
        }
      >
        <SelectTrigger size="sm" aria-label="Filter by price">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PRICE_BANDS.map((band) => (
            <SelectItem key={band} value={band}>
              {PRICE_BAND_LABELS[band]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={String(value.minRating)}
        onValueChange={(next) =>
          onChange({ ...value, minRating: Number(next) })
        }
      >
        <SelectTrigger size="sm" aria-label="Filter by rating">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RATING_FILTERS.map((rating) => (
            <SelectItem key={rating} value={String(rating)}>
              {rating === 0 ? "Any rating" : `${rating.toFixed(1)}+ rating`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={value.sort}
        onValueChange={(next) =>
          onChange({ ...value, sort: next as ProductFilters["sort"] })
        }
      >
        <SelectTrigger size="sm" aria-label="Sort products">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SORT_KEYS.map((sort) => (
            <SelectItem key={sort} value={sort}>
              {SORT_LABELS[sort]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {!isDefaultFilters(value) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange({ ...value, source: "all", price: "all", minRating: 0, sort: "score" })}
        >
          <RotateCcwIcon data-icon="inline-start" />
          Reset
        </Button>
      )}
    </div>
  )
}
