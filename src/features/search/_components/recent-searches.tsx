import { Button } from "@/components/ui/button"
import { useSearchStore } from "@/stores/search-store"
import { useSessionStore } from "@/stores/session-store"

export function RecentSearches() {
  const recent = useSearchStore((state) => state.recent)
  const search = useSearchStore((state) => state.search)
  const clearRecent = useSearchStore((state) => state.clearRecent)

  if (recent.length === 0) return null

  function run(query: string) {
    if (useSessionStore.getState().status === "disconnected") {
      useSessionStore.getState().openDialog()
      return
    }
    void search(query)
  }

  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-1">
      <span className="text-xs text-muted-foreground">Recent:</span>
      {recent.map((query) => (
        <Button
          key={query}
          variant="ghost"
          size="xs"
          className="max-w-52 text-muted-foreground"
          onClick={() => run(query)}
        >
          <span className="truncate">{query}</span>
        </Button>
      ))}
      <Button
        variant="ghost"
        size="xs"
        className="text-muted-foreground"
        onClick={clearRecent}
      >
        Clear
      </Button>
    </div>
  )
}
