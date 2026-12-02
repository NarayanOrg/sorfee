export const SOURCES = [
  "tiktok",
  "aliexpress",
  "alibaba",
  "amazon",
  "xianyu",
] as const

export type SourceId = (typeof SOURCES)[number]

export const SOURCE_LABELS: Record<SourceId, string> = {
  tiktok: "TikTok Shop",
  aliexpress: "AliExpress",
  alibaba: "Alibaba",
  amazon: "Amazon",
  xianyu: "Xianyu",
}

export const SOURCE_DESCRIPTIONS: Record<SourceId, string> = {
  tiktok: "Trending social commerce products",
  aliexpress: "Low-cost sourcing and resale options",
  alibaba: "Wholesale pricing, MOQs and suppliers",
  amazon: "Established demand and review depth",
  xianyu: "Second-hand demand and price gaps",
}

export const MAX_INPUT_LENGTH = 500
export const MIN_RESULTS = 5
export const MAX_RESULTS = 20
export const DEFAULT_RESULTS = 10
export const MAX_VIDEOS_PER_PLATFORM = 4
export const TIKTOK_COUNTRY = "US"

export const VIDEO_PLATFORMS = ["tiktok", "youtube", "instagram"] as const

export type VideoPlatform = (typeof VIDEO_PLATFORMS)[number]

export const VIDEO_PLATFORM_LABELS: Record<VideoPlatform, string> = {
  tiktok: "TikTok",
  youtube: "YouTube",
  instagram: "Instagram",
}

export const ESTIMATED_SCRIPT_COST = 0.02
export const ESTIMATED_VIDEOS_COST = 0.02

// Quoted from AIsa per endpoint (2026-12). TikTok can make a second fallback
// call, so its estimate covers both.
export const SOURCE_COST_ESTIMATES: Record<SourceId, number> = {
  tiktok: 0.024,
  aliexpress: 0.015,
  alibaba: 0.0005,
  amazon: 0.015,
  xianyu: 0.03,
}

export function estimateSearchCost(sources: readonly SourceId[]): number {
  const total = sources.reduce(
    (sum, source) => sum + SOURCE_COST_ESTIMATES[source],
    0,
  )
  return Math.ceil(total * 100) / 100
}

export const ESTIMATED_SEARCH_COST = estimateSearchCost(SOURCES)

export const COMPARE_LIMIT = 3
export const RECENT_SEARCH_LIMIT = 10

export const SCRIPT_TONES = ["energetic", "friendly", "premium", "urgent"] as const
export type ScriptTone = (typeof SCRIPT_TONES)[number]

export const SCRIPT_TONE_LABELS: Record<ScriptTone, string> = {
  energetic: "Energetic",
  friendly: "Friendly",
  premium: "Premium",
  urgent: "Urgent",
}

export const SCRIPT_LENGTHS = [15, 30, 60] as const
export type ScriptLength = (typeof SCRIPT_LENGTHS)[number]

export const SCRIPT_AUDIENCES = [
  "general",
  "gen-z",
  "parents",
  "professionals",
  "gift-buyers",
] as const
export type ScriptAudience = (typeof SCRIPT_AUDIENCES)[number]

export const SCRIPT_AUDIENCE_LABELS: Record<ScriptAudience, string> = {
  general: "General",
  "gen-z": "Gen Z",
  parents: "Parents",
  professionals: "Professionals",
  "gift-buyers": "Gift buyers",
}

export const SCRIPT_LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Portuguese",
] as const
export type ScriptLanguage = (typeof SCRIPT_LANGUAGES)[number]

export type ScriptOptions = {
  tone: ScriptTone
  lengthSeconds: ScriptLength
  audience: ScriptAudience
  language: ScriptLanguage
}

export const DEFAULT_SCRIPT_OPTIONS: ScriptOptions = {
  tone: "energetic",
  lengthSeconds: 30,
  audience: "general",
  language: "English",
}

export const SCORE_WEIGHTS = {
  demand: 0.35,
  momentum: 0.3,
  saturation: 0.2,
  margin: 0.15,
} as const

export type SignalKey = keyof typeof SCORE_WEIGHTS

export const SIGNAL_LABELS: Record<SignalKey, string> = {
  demand: "Demand",
  momentum: "Momentum",
  saturation: "Room to enter",
  margin: "Price headroom",
}
