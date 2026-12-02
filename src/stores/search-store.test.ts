import { afterEach, describe, expect, it, vi } from "vitest"

import { SOURCES } from "@/lib/constants"
import { useSearchStore } from "./search-store"

describe("search store request", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    useSearchStore.setState({
      input: "",
      status: "idle",
      selectedSources: [...SOURCES],
      resultCount: 10,
      ranked: [],
    })
  })

  it("sends the selected sources and result count", async () => {
    let body = ""
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        body = typeof init?.body === "string" ? init.body : ""
        return new Response('{"type":"done"}\n', {
          status: 200,
          headers: { "Content-Type": "application/x-ndjson" },
        })
      }),
    )

    useSearchStore.setState({
      input: "espresso maker",
      selectedSources: ["tiktok", "amazon"],
      resultCount: 20,
    })

    await useSearchStore.getState().search()

    expect(body).not.toBe("")
    expect(JSON.parse(body)).toEqual({
      input: "espresso maker",
      sources: ["tiktok", "amazon"],
      limit: 20,
    })
  })
})