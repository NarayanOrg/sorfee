import { useId, useState } from "react"
import { LoaderCircleIcon, SearchIcon } from "lucide-react"

import { SplitButton } from "@/components/ui/split-button"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"
import {
  MAX_INPUT_LENGTH,
  MAX_RESULTS,
  MIN_RESULTS,
  SOURCE_LABELS,
  SOURCES,
  estimateSearchCost,
  type SourceId,
} from "@/lib/constants"
import { searchRequestSchema } from "@/lib/schemas"
import { useSearchStore } from "@/stores/search-store"
import { useSessionStore } from "@/stores/session-store"

const EXAMPLES = [
  "portable espresso maker",
  "pet hair remover",
  "magnetic phone mount",
]

export function SearchForm() {
  const id = useId()
  const input = useSearchStore((state) => state.input)
  const setInput = useSearchStore((state) => state.setInput)
  const search = useSearchStore((state) => state.search)
  const status = useSearchStore((state) => state.status)
  const selectedSources = useSearchStore((state) => state.selectedSources)
  const setSources = useSearchStore((state) => state.setSources)
  const resultCount = useSearchStore((state) => state.resultCount)
  const setResultCount = useSearchStore((state) => state.setResultCount)
  const [error, setError] = useState<string | null>(null)

  const running = status === "running"
  const estimate = estimateSearchCost(selectedSources)

  function submit() {
    const parsed = searchRequestSchema.safeParse({ input })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a product or link.")
      return
    }
    setError(null)
    if (useSessionStore.getState().status === "disconnected") {
      useSessionStore.getState().openDialog()
      return
    }
    void search(parsed.data.input)
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <div className="group relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-[1.4rem] bg-linear-to-r from-blue-500 to-rose-500 opacity-30 blur-lg transition-opacity duration-300 group-focus-within:opacity-50 dark:opacity-25"
        />
        <div className="relative rounded-2xl bg-background p-[1.5px]">
          <Textarea
            id={id}
            name="input"
            value={input}
            onChange={(event) => {
              setInput(event.target.value.slice(0, MAX_INPUT_LENGTH))
              if (error) setError(null)
            }}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault()
                submit()
              }
            }}
            placeholder="Describe a product, or paste a TikTok Shop, AliExpress, Alibaba, Amazon or Xianyu link..."
            aria-label="Product description or marketplace link"
            aria-invalid={Boolean(error)}
            className="min-h-36 w-full resize-none rounded-[calc(1rem-1.5px)] border-0 bg-background px-5 py-4 text-base leading-relaxed shadow-none focus-visible:border-0 focus-visible:ring-0 sm:min-h-44 sm:text-[17px]"
            maxLength={MAX_INPUT_LENGTH}
          />
        </div>
      </div>

      <Label htmlFor={id} className="sr-only">
        Product description or marketplace link
      </Label>

      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-3 space-y-3 rounded-xl border bg-card/50 p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs font-medium text-muted-foreground">
            Sources
          </span>
          <ToggleGroup
            type="multiple"
            value={selectedSources}
            onValueChange={(next) => setSources(next as SourceId[])}
            variant="outline"
            size="sm"
            spacing={2}
            disabled={running}
            aria-label="Marketplaces to search"
            className="flex-wrap"
          >
            {SOURCES.map((source) => (
              <ToggleGroupItem
                key={source}
                value={source}
                size={'sm'}
                className="px-2.5 text-xs font-medium text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                {SOURCE_LABELS[source]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-3">
            <span className="text-xs font-medium text-muted-foreground">
              Results
            </span>
            <Slider
              value={[resultCount]}
              onValueChange={(next) =>
                setResultCount(next[0] ?? resultCount)
              }
              min={MIN_RESULTS}
              max={MAX_RESULTS}
              step={5}
              disabled={running}
              aria-label="Number of results"
              className="w-36 shrink-0 sm:w-44"
            />
            <span className="text-xs font-medium tabular-nums">
              {resultCount}
            </span>
          </div>

          <span className="text-xs text-muted-foreground tabular-nums">
            est. ~${estimate.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-xs text-muted-foreground">Try:</span>
          {EXAMPLES.map((example) => (
            <Button
              key={example}
              type="button"
              variant="ghost"
              size="xs"
              className="text-muted-foreground"
              onClick={() => {
                setInput(example)
                setError(null)
              }}
            >
              {example}
            </Button>
          ))}
        </div>

        <SplitButton
          type="submit"
          disabled={running}
          icon={
            running ? (
              <LoaderCircleIcon className="size-5 shrink-0 motion-safe:animate-spin" />
            ) : (
              <SearchIcon className="size-5 shrink-0" />
            )
          }
          className="w-full sm:w-auto sm:min-w-44"
        >
          {running ? "Searching…" : "Find products"}
        </SplitButton>
      </div>
    </form>
  )
}