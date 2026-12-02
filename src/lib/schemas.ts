import { z } from "zod"

import {
  MAX_RESULTS,
  MIN_RESULTS,
  SCRIPT_AUDIENCES,
  SCRIPT_LANGUAGES,
  SCRIPT_TONES,
  SOURCES,
  VIDEO_PLATFORMS,
  type SignalKey,
  type SourceId,
  type VideoPlatform,
} from "@/lib/constants"

export const sourceIdSchema = z.enum(SOURCES)

const nullableNumber = z.number().finite().nonnegative().nullable()

export const productMetricsSchema = z.object({
  sales: nullableNumber,
  sales7d: nullableNumber,
  creators: nullableNumber,
  gmv7d: nullableNumber,
  reviews: nullableNumber,
})

export const rawProductSchema = z.object({
  id: z.string().min(1).max(200),
  platformId: z.string().min(1).max(120),
  source: sourceIdSchema,
  title: z.string().min(1).max(500),
  url: z.string().max(2000).nullable(),
  image: z.string().max(2000).nullable(),
  price: nullableNumber,
  currency: z.string().max(8).nullable(),
  rating: z.number().finite().min(0).max(5).nullable(),
  metrics: productMetricsSchema,
})

export const signalsSchema = z.object({
  demand: z.number().min(0).max(100).nullable(),
  momentum: z.number().min(0).max(100).nullable(),
  saturation: z.number().min(0).max(100).nullable(),
  margin: z.number().min(0).max(100).nullable(),
})

export const rankedProductSchema = rawProductSchema.extend({
  score: z.number().min(0).max(100).nullable(),
  confidence: z.number().min(0).max(100),
  signals: signalsSchema,
})

export const searchRequestSchema = z.object({
  input: z.string().trim().min(1, "Describe a product or paste a link.").max(500),
  sources: z.array(sourceIdSchema).min(1).max(SOURCES.length).optional(),
  limit: z.number().int().min(MIN_RESULTS).max(MAX_RESULTS).optional(),
})

export const sessionRequestSchema = z.object({
  apiKey: z
    .string()
    .trim()
    .min(8, "Enter your AIsa API key.")
    .max(300, "That API key is too long."),
})

export const videosRequestSchema = z.object({
  query: z.string().trim().min(1, "Search text is too short.").max(300),
})

export const scriptOptionsSchema = z.object({
  tone: z.enum(SCRIPT_TONES),
  lengthSeconds: z.union([z.literal(15), z.literal(30), z.literal(60)]),
  audience: z.enum(SCRIPT_AUDIENCES),
  language: z.enum(SCRIPT_LANGUAGES),
})

export const scriptRequestSchema = z.object({
  product: rankedProductSchema,
  options: scriptOptionsSchema.optional(),
})

export const videoSchema = z.object({
  id: z.string().min(1).max(300),
  platform: z.enum(VIDEO_PLATFORMS),
  title: z.string().max(500).nullable(),
  url: z.string().max(2000).nullable(),
  thumbnail: z.string().max(2000).nullable(),
  author: z.string().max(120).nullable(),
  views: nullableNumber,
  likes: nullableNumber,
  comments: nullableNumber,
  durationSeconds: nullableNumber,
})

export const scriptResultSchema = z.object({
  hook: z.string().min(1).max(600),
  script: z.string().min(1).max(5000),
  shots: z
    .array(
      z.object({
        time: z.string().max(40),
        shot: z.string().max(500),
      }),
    )
    .max(12)
    .default([]),
  caption: z.string().max(1200).default(""),
  hashtags: z.array(z.string().max(60)).max(15).default([]),
  ideas: z.array(z.string().max(400)).max(8).default([]),
  generatedBy: z.enum(["ai", "fallback"]).default("ai"),
})

export type ProductMetrics = z.infer<typeof productMetricsSchema>
export type RawProduct = z.infer<typeof rawProductSchema>
export type RankedProduct = z.infer<typeof rankedProductSchema>
export type Signals = z.infer<typeof signalsSchema>
export type Video = z.infer<typeof videoSchema>
export type VideoErrors = Partial<Record<VideoPlatform, string>>
export type ScriptResult = z.infer<typeof scriptResultSchema>

export type SearchEvent =
  | { type: "status"; message: string }
  | {
      type: "meta"
      query: string
      note: string | null
      estimatedCost: number
      sources: SourceId[]
    }
  | { type: "source_start"; source: SourceId }
  | { type: "source_products"; source: SourceId; products: RawProduct[] }
  | { type: "source_done"; source: SourceId; count: number }
  | { type: "source_error"; source: SourceId; message: string }
  | { type: "ranked"; products: RankedProduct[] }
  | { type: "done" }
  | { type: "error"; message: string }

export type SignalScore = {
  key: SignalKey
  value: number | null
}
