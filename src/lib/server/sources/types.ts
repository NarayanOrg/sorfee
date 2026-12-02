import type { RawProduct } from "@/lib/schemas"

export type SourceSearch = (
  query: string,
  apiKey: string,
  signal?: AbortSignal,
) => Promise<RawProduct[]>
