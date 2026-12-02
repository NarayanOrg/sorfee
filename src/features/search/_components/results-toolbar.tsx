import {
  DownloadIcon,
  FileJsonIcon,
  FileTextIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { DisplayProduct } from "@/hooks/use-search"
import {
  downloadFile,
  slugify,
  toJson,
  toMarkdown,
} from "../_libs/export"

export function ResultsToolbar({
  query,
  products,
  total,
  isRanked,
}: {
  query: string | null
  products: DisplayProduct[]
  total: number
  isRanked: boolean
}) {
  async function copy(kind: "md" | "json") {
    const content =
      kind === "md"
        ? toMarkdown(query, products)
        : toJson(query, products)

    try {
      await navigator.clipboard.writeText(content)
      toast.success(kind === "md" ? "Markdown copied." : "JSON copied.")
    } catch {
      toast.error("Copy failed. Download the file instead.")
    }
  }

  function download(kind: "md" | "json") {
    const base = `sorfee-${slugify(query ?? "")}`
    if (kind === "md") {
      downloadFile(`${base}.md`, toMarkdown(query, products), "text/markdown")
    } else {
      downloadFile(`${base}.json`, toJson(query, products), "application/json")
    }
    toast.success(kind === "md" ? "Markdown downloaded." : "JSON downloaded.")
  }

  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          {isRanked ? "Top opportunities" : "Results coming in"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {isRanked
            ? products.length === total
              ? `${products.length} ranked by demand, momentum, competition and price headroom.`
              : `${products.length} of ${total} ranked products match your filters.`
            : `${products.length} found so far. Ranking when every source finishes.`}
        </p>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" disabled={products.length === 0}>
            <DownloadIcon data-icon="inline-start" />
            Export
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel>Copy</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => void copy("md")}>
            <FileTextIcon />
            Copy as Markdown
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void copy("json")}>
            <FileJsonIcon />
            Copy as JSON
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Download</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => download("md")}>
            <DownloadIcon />
            Markdown file
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => download("json")}>
            <DownloadIcon />
            JSON file
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
