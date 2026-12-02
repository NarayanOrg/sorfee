import { createFileRoute } from "@tanstack/react-router"

import { DEFAULT_SCRIPT_OPTIONS } from "@/lib/constants"
import { generateScript } from "@/lib/server/llm.server"
import {
  requireSession,
  sessionErrorResponse,
} from "@/lib/server/session.server"
import { scriptRequestSchema } from "@/lib/schemas"

export const Route = createFileRoute("/api/script")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown
        try {
          body = await request.json()
        } catch {
          return Response.json(
            { error: "Send a JSON body with a product." },
            { status: 400 },
          )
        }

        const parsed = scriptRequestSchema.safeParse(body)
        if (!parsed.success) {
          return Response.json(
            { error: "Invalid product data." },
            { status: 400 },
          )
        }

        try {
          const { apiKey } = await requireSession(request, request.signal)
          const script = await generateScript(
            parsed.data.product,
            parsed.data.options ?? DEFAULT_SCRIPT_OPTIONS,
            apiKey,
          )
          return Response.json(
            { script },
            { headers: { "Cache-Control": "no-store" } },
          )
        } catch (error) {
          return sessionErrorResponse(error)
        }
      },
    },
  },
})
