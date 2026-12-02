import { createFileRoute } from "@tanstack/react-router"

import { SearchPage } from "@/features/search/_components/search-page"

export type IndexSearch = { q?: string }

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): IndexSearch => {
    const q = typeof search.q === "string" ? search.q.trim().slice(0, 500) : ""
    return q ? { q } : {}
  },
  component: SearchPage,
})
