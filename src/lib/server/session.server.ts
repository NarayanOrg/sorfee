import { AisaError, aisaRequest, errorMessage } from "@/lib/server/aisa.server"
import { readNumber, readRecord } from "@/lib/parse"

const COOKIE_NAME = "sorfee_key"
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30
const BALANCE_TIMEOUT_MS = 8_000
const VERIFY_RETRY_DELAY_MS = 400

export type SessionInfo = {
  apiKey: string
  balance: number | null
}

export class SessionError extends Error {
  readonly status: number

  constructor(message: string, status = 401) {
    super(message)
    this.name = "SessionError"
    this.status = status
  }
}

export function readApiKey(request: Request): string | null {
  const header = request.headers.get("cookie")
  if (!header) return null

  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=")
    if (name !== COOKIE_NAME) continue

    try {
      const value = decodeURIComponent(rest.join("="))
      return value.trim() || null
    } catch {
      return null
    }
  }

  return null
}

function isHttps(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim()
  if (forwarded) return forwarded === "https"

  try {
    return new URL(request.url).protocol === "https:"
  } catch {
    return false
  }
}

export function sessionCookie(request: Request, apiKey: string): string {
  const secure = isHttps(request) ? "; Secure" : ""
  return `${COOKIE_NAME}=${encodeURIComponent(apiKey)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${MAX_AGE_SECONDS}${secure}`
}

export function clearSessionCookie(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve()
      return
    }
    const done = () => {
      clearTimeout(timer)
      signal?.removeEventListener("abort", done)
      resolve()
    }
    const timer = setTimeout(done, ms)
    signal?.addEventListener("abort", done, { once: true })
  })
}

async function fetchBalance(
  apiKey: string,
  signal?: AbortSignal,
): Promise<number | null> {
  const payload = await aisaRequest(
    "/v1/credits/balance",
    { apiKey, signal },
    BALANCE_TIMEOUT_MS,
  )
  const micros = readNumber(
    readRecord(payload)?.available_balance_micros_usd,
  )
  return micros === null ? null : Math.round(micros / 10_000) / 100
}

export async function verifyApiKey(
  apiKey: string,
  signal?: AbortSignal,
): Promise<number | null> {
  let lastError: unknown

  // A timeout or outage is not a logout. Retry once before giving up, so a
  // single blip cannot flip a live session to disconnected.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await fetchBalance(apiKey, signal)
    } catch (error) {
      lastError = error

      if (
        error instanceof AisaError &&
        (error.status === 401 || error.status === 403)
      ) {
        throw new SessionError(
          "That AIsa API key is not valid. Check it and try again.",
          401,
        )
      }

      if (attempt === 0 && !signal?.aborted) {
        await sleep(VERIFY_RETRY_DELAY_MS, signal)
      }
    }
  }

  throw lastError
}

export async function requireSession(
  request: Request,
  signal?: AbortSignal,
): Promise<SessionInfo> {
  const apiKey = readApiKey(request)
  if (!apiKey) {
    throw new SessionError("Add your AIsa API key to continue.", 401)
  }

  const balance = await verifyApiKey(apiKey, signal)
  return { apiKey, balance }
}

export function sessionErrorResponse(error: unknown): Response {
  const status = error instanceof SessionError ? error.status : 502
  return Response.json(
    { error: errorMessage(error) },
    { status, headers: { "Cache-Control": "no-store" } },
  )
}
