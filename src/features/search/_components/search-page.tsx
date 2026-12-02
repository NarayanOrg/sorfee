import { useEffect, useRef, useState } from "react"
import {
  ArrowRightIcon,
  LayersIcon,
  SearchIcon,
  WandSparklesIcon,
} from "lucide-react"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { toast } from "sonner"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ThemeToggle } from "@/components/theme-toggle"
import { GitHubStars } from "@/components/github-stars"
import { ApiKeyDialog } from "@/features/auth/_components/api-key-dialog"
import { SessionBadge } from "@/features/auth/_components/session-badge"
import { COMPARE_LIMIT } from "@/lib/constants"
import { useSearch as useSearchResults } from "@/hooks/use-search"
import { RecentSearches } from "./recent-searches"
import { CompareBar } from "./compare-bar"
import { ProductGrid, ProductGridSkeleton } from "./product-grid"
import { ProductDetailsDialog } from "./product-details-dialog"
import { ResultsFilters } from "./results-filters"
import { ResultsToolbar } from "./results-toolbar"
import { SearchForm } from "./search-form"
import { SourceLogos } from "./source-logos"
import { SourceProgress } from "./source-progress"
import { VideoWall } from "./video-wall"
import {
  DEFAULT_PRODUCT_FILTERS,
  filterAndSortProducts,
  type ProductFilters,
} from "../_libs/filters"
import { useSearchStore } from "@/stores/search-store"
import { useSessionStore } from "@/stores/session-store"

const STEPS = [
  {
    icon: SearchIcon,
    title: "Describe or paste",
    body: "Write what you want to sell, or drop a TikTok Shop, AliExpress, Alibaba, Amazon or Xianyu link.",
  },
  {
    icon: LayersIcon,
    title: "Compare live signals",
    body: "Demand, momentum, competition and price headroom from five marketplaces, ranked in one list.",
  },
  {
    icon: WandSparklesIcon,
    title: "Script and export",
    body: "Generate a 30-second script, pull reference videos, and export Markdown or JSON.",
  },
]

function HowItWorks() {
  return (
    <div className="mx-auto grid max-w-4xl gap-3 sm:grid-cols-3">
      {STEPS.map(({ icon: Icon, title, body }, index) => (
        <div key={title} className="rounded-xl border bg-card/50 p-4">
          <div className="flex items-center justify-between">
            <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">
              0{index + 1}
            </span>
          </div>
          <h3 className="mt-3 text-sm font-medium">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {body}
          </p>
        </div>
      ))}
    </div>
  )
}

export function SearchPage() {
  const {
    status,
    phase,
    error,
    note,
    query,
    input,
    sourceStatus,
    sourceCounts,
    sourceErrors,
    activeSources,
    displayProducts,
    isRanked,
    search,
  } = useSearchResults()
  const { q: urlQuery } = useSearch({ from: "/" })
  const navigate = useNavigate()
  const sessionStatus = useSessionStore((state) => state.status)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [filters, setFilters] = useState<ProductFilters>(DEFAULT_PRODUCT_FILTERS)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const autoRan = useRef<string | null>(null)

  const selected =
    displayProducts.find((product) => product.id === selectedId) ?? null
  const visibleProducts = filterAndSortProducts(displayProducts, filters)
  const compareProducts = displayProducts.filter((product) =>
    compareIds.includes(product.id),
  )
  const running = status === "running"
  const hasActivity = status !== "idle"

  useEffect(() => {
    useSearchStore.getState().loadRecent()
  }, [])

  // A shared or refreshed ?q= runs once, after the key is known.
  useEffect(() => {
    if (!urlQuery) return
    if (autoRan.current === urlQuery) return
    if (status !== "idle" || sessionStatus === "loading") return

    useSearchStore.getState().setInput(urlQuery)
    if (sessionStatus !== "connected") return

    autoRan.current = urlQuery
    void search(urlQuery)
  }, [urlQuery, sessionStatus, status, search])

  // Keep the URL in sync with the current query.
  useEffect(() => {
    if (status === "idle") return
    if (!input || input === urlQuery) return
    void navigate({ to: "/", search: { q: input }, replace: true })
  }, [status, input, urlQuery, navigate])

  useEffect(() => {
    if (running) setCompareIds([])
  }, [running])

  function toggleCompare(id: string) {
    if (!compareIds.includes(id) && compareIds.length >= COMPARE_LIMIT) {
      toast.message(`You can compare up to ${COMPARE_LIMIT} products.`)
      return
    }
    setCompareIds((ids) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
    )
  }

  function startNewSearch() {
    useSearchStore.getState().reset()
    useSearchStore.getState().setInput("")
    void navigate({ to: "/", search: {}, replace: true })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4">
          <a
            href="/"
            className="flex items-center gap-2 font-heading font-semibold tracking-tight"
          >
            <img
              src="/logo.png"
              alt=""
              width={28}
              height={28}
              className="size-7 rounded-md object-cover"
            />
            Sorfee
          </a>
          <div className="flex items-center gap-1">
            <GitHubStars />
            <SessionBadge />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-10 sm:pt-16">
        <section className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            Product research in one prompt
          </Badge>
          <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-6xl">
            Find winning products before they peak.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Describe a product or paste a marketplace link. Sorfee ranks live
            results from five sources, then drafts the video that sells it.
          </p>
          <SourceLogos />
        </section>

        <div className="mx-auto mt-8 max-w-2xl">
          <SearchForm />
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Billed to your own AIsa key · results are not stored
          </p>
          {status !== "running" && <RecentSearches />}
        </div>

        {status === "idle" && <VideoWall />}

        {note && (
          <Alert className="mx-auto mt-6 max-w-2xl">
            <AlertTitle>Link resolved</AlertTitle>
            <AlertDescription>{note}</AlertDescription>
          </Alert>
        )}

        {status === "error" && error && (
          <Alert variant="destructive" className="mx-auto mt-6 max-w-2xl">
            <AlertTitle>Search failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
            <AlertAction>
              <Button
                variant="outline"
                size="xs"
                onClick={() => void search()}
              >
                Retry
              </Button>
            </AlertAction>
          </Alert>
        )}

        {hasActivity && (
          <div className="mt-8">
            <SourceProgress
              phase={phase}
              status={status}
              sources={activeSources}
              sourceStatus={sourceStatus}
              sourceCounts={sourceCounts}
              sourceErrors={sourceErrors}
            />
          </div>
        )}

        <section className="mt-6">
          {displayProducts.length > 0 ? (
            <div className="space-y-4">
              <ResultsToolbar
                query={query}
                products={visibleProducts}
                total={displayProducts.length}
                isRanked={isRanked}
              />
              {isRanked && (
                <ResultsFilters value={filters} onChange={setFilters} />
              )}
              {visibleProducts.length > 0 ? (
                <ProductGrid
                  products={visibleProducts}
                  onOpen={(id) => setSelectedId(id)}
                  compareIds={compareIds}
                  onToggleCompare={toggleCompare}
                />
              ) : (
                <Empty className="border py-14">
                  <EmptyHeader>
                    <EmptyTitle>No products match these filters</EmptyTitle>
                    <EmptyDescription>
                      Widen the price range, clear the rating filter, or reset
                      to see all {displayProducts.length} results.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setFilters(DEFAULT_PRODUCT_FILTERS)}
                    >
                      Reset filters
                    </Button>
                  </EmptyContent>
                </Empty>
              )}
            </div>
          ) : running ? (
            <ProductGridSkeleton />
          ) : status === "done" ? (
            <Empty className="border py-14">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchIcon aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>No products found</EmptyTitle>
                <EmptyDescription>
                  Try a broader description, a different product name, or a
                  direct marketplace link.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={startNewSearch}
                >
                  New search
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <HowItWorks />
          )}
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            Self-hosted. Your key stays in an HttpOnly cookie; searches are not
            stored on the server. Recent queries stay in your browser.
          </p>
          <p>
            Built with TanStack Start and AIsa. Signals and costs are estimates.
          </p>
        </div>
      </footer>

      <CompareBar
        products={compareProducts}
        onRemove={toggleCompare}
        onClear={() => setCompareIds([])}
      />

      <ProductDetailsDialog
        product={selected}
        products={displayProducts}
        onClose={() => setSelectedId(null)}
      />
      <ApiKeyDialog />
    </div>
  )
}
