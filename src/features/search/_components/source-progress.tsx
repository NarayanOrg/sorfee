import {
  CheckIcon,
  CircleDashedIcon,
  Loader2Icon,
  TriangleAlertIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  SOURCE_LABELS,
  SOURCES,
  type SourceId,
} from "@/lib/constants"
import type { SourceStatus } from "@/stores/search-store"

const ICONS = {
  idle: CircleDashedIcon,
  queued: CircleDashedIcon,
  loading: Loader2Icon,
  done: CheckIcon,
  error: TriangleAlertIcon,
} as const

function statusLabel(status: SourceStatus, count: number): string {
  switch (status) {
    case "loading":
      return "Searching"
    case "done":
      return `${count} found`
    case "error":
      return "Failed"
    case "queued":
      return "Queued"
    default:
      return "Waiting"
  }
}

export function SourceProgress({
  phase,
  status,
  sources = SOURCES,
  sourceStatus,
  sourceCounts,
  sourceErrors,
}: {
  phase: string
  status: "idle" | "running" | "done" | "error"
  sources?: readonly SourceId[]
  sourceStatus: Record<string, SourceStatus>
  sourceCounts: Record<string, number>
  sourceErrors: Record<string, string | undefined>
}) {
  return (
    <section
      className="rounded-xl border bg-card/60 p-4"
      aria-live="polite"
      aria-busy={status === "running"}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {status === "running"
            ? phase ||
              `Searching ${sources.length} marketplace${sources.length === 1 ? "" : "s"}`
            : status === "done"
              ? "Search complete"
              : status === "error"
                ? "Search stopped"
                : "Sources"}
        </p>
        <p className="text-xs text-muted-foreground">
          Results are live estimates, not guarantees.
        </p>
      </div>

      <ul className="mt-3 flex flex-wrap gap-2">
        {sources.map((source) => {
          const state = sourceStatus[source] ?? "idle"
          const Icon = ICONS[state]

          return (
            <li key={source}>
              <Badge
                variant={state === "error" ? "destructive" : "outline"}
                className="gap-1.5 py-1"
                title={sourceErrors[source] ?? undefined}
              >
                <Icon
                  className={state === "loading" ? "animate-spin" : undefined}
                  aria-hidden="true"
                />
                {SOURCE_LABELS[source]}
                <span className="text-muted-foreground">
                  {statusLabel(state, sourceCounts[source] ?? 0)}
                </span>
              </Badge>
            </li>
          )
        })}
      </ul>

      {Object.entries(sourceErrors).map(([source, message]) =>
        message ? (
          <p key={source} className="mt-2 text-xs text-destructive">
            {SOURCE_LABELS[source as keyof typeof SOURCE_LABELS]}:{" "}
            {message}
          </p>
        ) : null,
      )}
    </section>
  )
}
