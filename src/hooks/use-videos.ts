import { useCallback } from "react"

import type { Video, VideoErrors } from "@/lib/schemas"
import type { DisplayProduct } from "@/hooks/use-search"
import { useContentStore } from "@/stores/content-store"
import { useSessionStore } from "@/stores/session-store"

function messageOf(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "Could not load reference videos."
}

function errorsOf(payload: unknown): VideoErrors {
  if (!payload || typeof payload !== "object" || !("errors" in payload)) {
    return {}
  }
  const errors = payload.errors
  if (!errors || typeof errors !== "object") return {}
  return errors
}

export function useVideos(product: DisplayProduct) {
  const key = product.id
  const entry = useContentStore((state) => state.videos[key])

  const load = useCallback(
    async (force = false) => {
      const current = useContentStore.getState().videos[key]
      if (current?.status === "loading") return
      if (!force && current?.videos !== null && current?.videos !== undefined) {
        return
      }

      useContentStore.getState().patchVideos(key, {
        status: "loading",
        error: null,
      })

      try {
        const response = await fetch("/api/videos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: product.title }),
        })
        const payload: unknown = await response.json().catch(() => null)

        if (!response.ok) {
          if (response.status === 401) {
            useSessionStore.getState().markDisconnected()
          }
          const message =
            payload && typeof payload === "object" && "error" in payload
              ? String(payload.error)
              : `Could not load videos (${response.status}).`
          throw new Error(message)
        }

        const list =
          payload && typeof payload === "object" && "videos" in payload
            ? payload.videos
            : null

        useContentStore.getState().patchVideos(key, {
          videos: Array.isArray(list) ? (list as Video[]) : [],
          errors: errorsOf(payload),
          status: "done",
          error: null,
        })
      } catch (caught) {
        useContentStore.getState().patchVideos(key, {
          status: "error",
          error: messageOf(caught),
        })
      }
    },
    [key, product.title],
  )

  return {
    videos: entry?.videos ?? null,
    errors: entry?.errors ?? {},
    status: entry?.status ?? "idle",
    error: entry?.error ?? null,
    load,
  }
}
