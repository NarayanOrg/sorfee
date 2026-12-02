import { createFileRoute } from "@tanstack/react-router"

import { errorMessage } from "@/lib/server/aisa.server"
import {
  requireSession,
  sessionErrorResponse,
} from "@/lib/server/session.server"
import { runSearch } from "@/lib/server/search.server"
import { searchRequestSchema, type SearchEvent } from "@/lib/schemas"

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status })
}

export const Route = createFileRoute("/api/search")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown
        try {
          body = await request.json()
        } catch {
          return jsonError("Send a JSON body with an input field.", 400)
        }

        const parsed = searchRequestSchema.safeParse(body)
        if (!parsed.success) {
          return jsonError(
            parsed.error.issues[0]?.message ?? "Invalid search input.",
            400,
          )
        }

        let apiKey: string
        try {
          apiKey = (await requireSession(request, request.signal)).apiKey
        } catch (error) {
          return sessionErrorResponse(error)
        }

        const encoder = new TextEncoder()
        const signal = request.signal

        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            const send = (event: SearchEvent) => {
              controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
            }

            try {
              for await (const event of runSearch(
                parsed.data.input,
                apiKey,
                parsed.data.sources,
                parsed.data.limit,
                signal,
              )) {
                if (signal.aborted) break
                send(event)
              }
            } catch (error) {
              try {
                send({ type: "error", message: errorMessage(error) })
              } catch {
                // The client already disconnected.
              }
            } finally {
              try {
                controller.close()
              } catch {
                // The stream was already closed or cancelled.
              }
            }
          },
          cancel() {
            // request.signal aborts the in-flight AIsa calls.
          },
        })

        return new Response(stream, {
          headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-store, no-transform",
            "X-Accel-Buffering": "no",
          },
        })
      },
    },
  },
})
