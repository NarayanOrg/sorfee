import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useSessionStore } from "./session-store"

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

describe("session store", () => {
  beforeEach(() => {
    useSessionStore.setState({
      status: "loading",
      balance: null,
      error: null,
      dialogOpen: false,
      busy: false,
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("reconnects when the second check succeeds", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(502, { error: "down" }))
      .mockResolvedValueOnce(reply(200, { connected: true, balance: 18.5 }))
    vi.stubGlobal("fetch", fetchMock)

    await useSessionStore.getState().refresh()

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(useSessionStore.getState().status).toBe("connected")
    expect(useSessionStore.getState().balance).toBe(18.5)
  })

  it("keeps an existing session when the server cannot be reached", async () => {
    useSessionStore.setState({ status: "connected", balance: 18.5 })
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("network")),
    )

    await useSessionStore.getState().refresh()

    expect(useSessionStore.getState().status).toBe("connected")
    expect(useSessionStore.getState().balance).toBe(18.5)
  })

  it("logs out only when the server says the cookie is gone", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(reply(200, { connected: false })),
    )

    await useSessionStore.getState().refresh()

    expect(useSessionStore.getState().status).toBe("disconnected")
    expect(useSessionStore.getState().dialogOpen).toBe(true)
  })
})