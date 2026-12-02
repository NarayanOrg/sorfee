import { create } from "zustand"

import {
  DEFAULT_RESULTS,
  MAX_RESULTS,
  MIN_RESULTS,
  SOURCES,
  type SourceId,
} from "@/lib/constants"
import {
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
} from "@/lib/recent-searches"
import type { RawProduct, RankedProduct, SearchEvent } from "@/lib/schemas"
import { useContentStore } from "@/stores/content-store"
import { useSessionStore } from "@/stores/session-store"

export type SourceStatus = "idle" | "queued" | "loading" | "done" | "error"

type RecordBySource<T> = Record<SourceId, T>

function bySource<T>(value: T): RecordBySource<T> {
  return Object.fromEntries(SOURCES.map((source) => [source, value])) as RecordBySource<T>
}

function idleStatus(): RecordBySource<SourceStatus> {
  return bySource<SourceStatus>("idle")
}

function emptyProducts(): RecordBySource<RawProduct[]> {
  return Object.fromEntries(
    SOURCES.map((source) => [source, [] as RawProduct[]]),
  ) as RecordBySource<RawProduct[]>
}

function clientMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "Something went wrong."
}

function responseError(value: unknown): string | null {
  if (!value || typeof value !== "object" || !("error" in value)) return null
  return typeof value.error === "string" ? value.error : null
}

let activeController: AbortController | null = null

type SearchStore = {
  input: string
  query: string | null
  note: string | null
  status: "idle" | "running" | "done" | "error"
  phase: string
  error: string | null
  recent: string[]
  selectedSources: SourceId[]
  resultCount: number
  activeSources: SourceId[]
  sourceStatus: RecordBySource<SourceStatus>
  sourceCounts: RecordBySource<number>
  sourceErrors: Partial<Record<SourceId, string>>
  productsBySource: RecordBySource<RawProduct[]>
  ranked: RankedProduct[]
  setInput: (input: string) => void
  setSources: (sources: SourceId[]) => void
  setResultCount: (count: number) => void
  loadRecent: () => void
  clearRecent: () => void
  search: (input?: string) => Promise<void>
  reset: () => void
}

export const useSearchStore = create<SearchStore>()((set, get) => ({
  input: "",
  query: null,
  note: null,
  status: "idle",
  phase: "",
  error: null,
  recent: [],
  selectedSources: [...SOURCES],
  resultCount: DEFAULT_RESULTS,
  activeSources: [...SOURCES],
  sourceStatus: idleStatus(),
  sourceCounts: bySource(0),
  sourceErrors: {},
  productsBySource: emptyProducts(),
  ranked: [],

  setInput: (input) => set({ input }),

  setSources: (next) => {
    const cleaned = SOURCES.filter((source) => next.includes(source))
    if (cleaned.length === 0) return
    set({ selectedSources: cleaned })
  },

  setResultCount: (count) =>
    set({
      resultCount: Math.min(
        MAX_RESULTS,
        Math.max(MIN_RESULTS, Math.round(count)),
      ),
    }),

  loadRecent: () => set({ recent: readRecentSearches() }),

  clearRecent: () => {
    clearRecentSearches()
    set({ recent: [] })
  },

  reset: () => {
    activeController?.abort()
    activeController = null
    set({
      query: null,
      note: null,
      status: "idle",
      phase: "",
      error: null,
      activeSources: [...get().selectedSources],
      sourceStatus: idleStatus(),
      sourceCounts: bySource(0),
      sourceErrors: {},
      productsBySource: emptyProducts(),
      ranked: [],
    })
  },

  search: async (inputOverride) => {
    const input = (inputOverride ?? get().input).trim()
    if (!input) return

    activeController?.abort()
    const controller = new AbortController()
    activeController = controller

    const sources = SOURCES.filter((source) =>
      get().selectedSources.includes(source),
    )
    const limit = get().resultCount
    const queued = bySource<SourceStatus>("idle")
    for (const source of sources) queued[source] = "queued"

    useContentStore.getState().clear()
    const recent = addRecentSearch(input)

    set({
      input,
      query: null,
      note: null,
      status: "running",
      phase: "Starting search",
      error: null,
      recent,
      activeSources: [...sources],
      sourceStatus: queued,
      sourceCounts: bySource(0),
      sourceErrors: {},
      productsBySource: emptyProducts(),
      ranked: [],
    })

    const apply = (event: SearchEvent) => {
      switch (event.type) {
        case "status":
          set({ phase: event.message })
          break
        case "meta":
          set({
            query: event.query,
            note: event.note,
            activeSources: event.sources,
          })
          break
        case "source_start":
          set((state) => ({
            sourceStatus: { ...state.sourceStatus, [event.source]: "loading" },
          }))
          break
        case "source_products":
          set((state) => ({
            productsBySource: {
              ...state.productsBySource,
              [event.source]: event.products,
            },
          }))
          break
        case "source_done":
          set((state) => ({
            sourceStatus: { ...state.sourceStatus, [event.source]: "done" },
            sourceCounts: { ...state.sourceCounts, [event.source]: event.count },
          }))
          break
        case "source_error":
          set((state) => ({
            sourceStatus: { ...state.sourceStatus, [event.source]: "error" },
            sourceErrors: {
              ...state.sourceErrors,
              [event.source]: event.message,
            },
          }))
          break
        case "ranked":
          set({ ranked: event.products })
          break
        case "done":
          set({ status: "done", phase: "" })
          break
        case "error":
          set({ status: "error", error: event.message, phase: "" })
          break
      }
    }

    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, sources, limit }),
        signal: controller.signal,
      })

      if (!response.ok) {
        if (response.status === 401) {
          useSessionStore.getState().markDisconnected()
        }
        const payload: unknown = await response.json().catch(() => null)
        throw new Error(
          responseError(payload) ?? `Search failed (${response.status}).`,
        )
      }
      if (!response.body) throw new Error("The server returned no stream.")

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""

      for (;;) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })

        let newline = buffer.indexOf("\n")
        while (newline >= 0) {
          const line = buffer.slice(0, newline).trim()
          buffer = buffer.slice(newline + 1)
          if (line.length > 0) {
            try {
              apply(JSON.parse(line) as SearchEvent)
            } catch {
              // Ignore a malformed line; the next event still applies.
            }
          }
          newline = buffer.indexOf("\n")
        }
      }

      if (get().status === "running") {
        set({ status: "done", phase: "" })
      }
    } catch (error) {
      if (controller.signal.aborted) return
      set({ status: "error", error: clientMessage(error), phase: "" })
    }
  },
}))
