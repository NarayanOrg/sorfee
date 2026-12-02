import { create } from "zustand"

import type { ScriptOptions } from "@/lib/constants"
import type { ScriptResult, Video, VideoErrors } from "@/lib/schemas"

export function scriptCacheKey(
  productId: string,
  options: ScriptOptions,
): string {
  return [
    productId,
    options.tone,
    options.lengthSeconds,
    options.audience,
    options.language,
  ].join("|")
}

export type ScriptEntry = {
  script: ScriptResult | null
  status: "idle" | "loading" | "error"
  error: string | null
}

export type VideosEntry = {
  videos: Video[] | null
  errors: VideoErrors
  status: "idle" | "loading" | "error" | "done"
  error: string | null
}

type ContentStore = {
  scripts: Record<string, ScriptEntry | undefined>
  videos: Record<string, VideosEntry | undefined>
  patchScript: (key: string, patch: Partial<ScriptEntry>) => void
  patchVideos: (key: string, patch: Partial<VideosEntry>) => void
  clear: () => void
}

const EMPTY_SCRIPT: ScriptEntry = { script: null, status: "idle", error: null }
const EMPTY_VIDEOS: VideosEntry = {
  videos: null,
  errors: {},
  status: "idle",
  error: null,
}

export const useContentStore = create<ContentStore>()((set) => ({
  scripts: {},
  videos: {},

  patchScript: (key, patch) =>
    set((state) => ({
      scripts: {
        ...state.scripts,
        [key]: { ...(state.scripts[key] ?? EMPTY_SCRIPT), ...patch },
      },
    })),

  patchVideos: (key, patch) =>
    set((state) => ({
      videos: {
        ...state.videos,
        [key]: { ...(state.videos[key] ?? EMPTY_VIDEOS), ...patch },
      },
    })),

  clear: () => set({ scripts: {}, videos: {} }),
}))
