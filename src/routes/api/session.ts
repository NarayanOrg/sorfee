import { createFileRoute } from "@tanstack/react-router"

import { errorMessage } from "@/lib/server/aisa.server"
import {
  clearSessionCookie,
  readApiKey,
  sessionCookie,
  verifyApiKey,
  SessionError,
} from "@/lib/server/session.server"
import { sessionRequestSchema } from "@/lib/schemas"

const NO_STORE = "no-store"

function json(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": NO_STORE, ...headers },
  })
}

export const Route = createFileRoute("/api/session")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const apiKey = readApiKey(request)
        if (!apiKey) return json({ connected: false })

        try {
          const balance = await verifyApiKey(apiKey, request.signal)
          return json({ connected: true, balance })
        } catch (error) {
          if (error instanceof SessionError) {
            return json(
              { connected: false },
              200,
              { "Set-Cookie": clearSessionCookie() },
            )
          }

          // The cookie is still here; AIsa just could not confirm it right now.
          // Keep the user signed in and retry verification on the next request.
          return json({ connected: true, balance: null, degraded: true })
        }
      },

      POST: async ({ request }) => {
        let body: unknown
        try {
          body = await request.json()
        } catch {
          return json({ error: "Send a JSON body with an apiKey field." }, 400)
        }

        const parsed = sessionRequestSchema.safeParse(body)
        if (!parsed.success) {
          return json(
            {
              error:
                parsed.error.issues[0]?.message ?? "Enter your AIsa API key.",
            },
            400,
          )
        }

        try {
          const balance = await verifyApiKey(
            parsed.data.apiKey,
            request.signal,
          )
          return json(
            { connected: true, balance },
            200,
            { "Set-Cookie": sessionCookie(request, parsed.data.apiKey) },
          )
        } catch (error) {
          if (error instanceof SessionError) {
            return json({ error: error.message }, 401)
          }
          return json({ error: errorMessage(error) }, 502)
        }
      },

      DELETE: async () =>
        json({ connected: false }, 200, {
          "Set-Cookie": clearSessionCookie(),
        }),
    },
  },
})
