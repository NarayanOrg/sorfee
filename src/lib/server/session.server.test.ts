import { afterEach, describe, expect, it, vi } from "vitest"

import { SessionError, verifyApiKey } from "./session.server"

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

describe("verifyApiKey", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("retries a transient outage instead of reporting a logout", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(503, {}))
      .mockResolvedValueOnce(
        reply(200, { available_balance_micros_usd: 12_345_678 }),
      )
    vi.stubGlobal("fetch", fetchMock)

    await expect(verifyApiKey("test-key")).resolves.toBe(12.35)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("rejects a revoked key immediately, without a retry", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(401, {}))
    vi.stubGlobal("fetch", fetchMock)

    await expect(verifyApiKey("test-key")).rejects.toBeInstanceOf(SessionError)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})