const API_BASE = "https://api.aisa.one"
const REQUEST_TIMEOUT_MS = 25_000

export class AisaError extends Error {
  readonly status: number

  constructor(message: string, status = 500) {
    super(message)
    this.name = "AisaError"
    this.status = status
  }
}

function friendlyStatus(status: number): string {
  if (status === 401 || status === 403) {
    return "That AIsa API key is invalid or has been revoked."
  }
  if (status === 402) {
    return "The AIsa balance for this key is too low."
  }
  if (status === 429) {
    return "AIsa is rate limiting requests. Try again shortly."
  }
  if (status >= 500) {
    return "AIsa is temporarily unavailable."
  }
  return "AIsa could not complete the request."
}

export type AisaRequestInit = RequestInit & {
  apiKey: string
}

export async function aisaRequest(
  path: string,
  init: AisaRequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<unknown> {
  const { apiKey, ...requestInit } = init
  if (!apiKey.trim()) {
    throw new AisaError("AIsa API key is missing.", 401)
  }
  if (requestInit.signal?.aborted) {
    throw new AisaError("Request cancelled.", 499)
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  const externalSignal = requestInit.signal
  const abort = () => controller.abort()
  externalSignal?.addEventListener("abort", abort, { once: true })

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...requestInit,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
        ...(requestInit.body ? { "Content-Type": "application/json" } : {}),
        ...requestInit.headers,
      },
      signal: controller.signal,
    })

    const text = await response.text()

    if (!response.ok) {
      throw new AisaError(friendlyStatus(response.status), response.status)
    }

    try {
      return JSON.parse(text) as unknown
    } catch {
      throw new AisaError("AIsa returned an unreadable response.")
    }
  } catch (error) {
    if (error instanceof AisaError) throw error
    if (error instanceof Error && error.name === "AbortError") {
      throw new AisaError("AIsa took too long to respond. Try again.")
    }
    throw new AisaError("Could not reach AIsa.")
  } finally {
    clearTimeout(timer)
    externalSignal?.removeEventListener("abort", abort)
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return "Something went wrong."
}
