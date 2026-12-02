import { useCallback } from "react"

import {
  DEFAULT_SCRIPT_OPTIONS,
  type ScriptOptions,
} from "@/lib/constants"
import type { RankedProduct, ScriptResult } from "@/lib/schemas"
import { scriptCacheKey, useContentStore } from "@/stores/content-store"
import { useSessionStore } from "@/stores/session-store"

function messageOf(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "Could not generate the script."
}

export function useScript(
  product: RankedProduct | null,
  options: ScriptOptions = DEFAULT_SCRIPT_OPTIONS,
) {
  const key = product ? scriptCacheKey(product.id, options) : null
  const entry = useContentStore((state) =>
    key ? state.scripts[key] : undefined,
  )

  const generate = useCallback(
    async (force = false) => {
      if (!product) return

      const cacheKey = scriptCacheKey(product.id, options)
      const current = useContentStore.getState().scripts[cacheKey]
      if (current?.status === "loading") return
      if (!force && current?.script) return

      useContentStore.getState().patchScript(cacheKey, {
        status: "loading",
        error: null,
      })

      try {
        const response = await fetch("/api/script", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ product, options }),
        })
        const payload: unknown = await response.json().catch(() => null)

        if (!response.ok) {
          if (response.status === 401) {
            useSessionStore.getState().markDisconnected()
          }
          const message =
            payload && typeof payload === "object" && "error" in payload
              ? String(payload.error)
              : `Generation failed (${response.status}).`
          throw new Error(message)
        }

        if (!payload || typeof payload !== "object" || !("script" in payload)) {
          throw new Error("The server returned an unexpected response.")
        }

        useContentStore.getState().patchScript(cacheKey, {
          script: payload.script as ScriptResult,
          status: "idle",
          error: null,
        })
      } catch (caught) {
        useContentStore.getState().patchScript(cacheKey, {
          status: "error",
          error: messageOf(caught),
        })
      }
    },
    [product, options],
  )

  return {
    script: entry?.script ?? null,
    status: entry?.status ?? "idle",
    error: entry?.error ?? null,
    generate,
  }
}
