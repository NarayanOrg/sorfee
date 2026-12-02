import { createFileRoute } from "@tanstack/react-router"

import { getVideos } from "@/lib/server/videos.server"
import {
  requireSession,
  sessionErrorResponse,
} from "@/lib/server/session.server"
import { videosRequestSchema } from "@/lib/schemas"

export const Route = createFileRoute("/api/videos")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown
        try {
          body = await request.json()
        } catch {
          return Response.json(
            { error: "Send a JSON body with a query field." },
            { status: 400 },
          )
        }

        const parsed = videosRequestSchema.safeParse(body)
        if (!parsed.success) {
          return Response.json(
            { error: parsed.error.issues[0]?.message ?? "Invalid search text." },
            { status: 400 },
          )
        }

        try {
          const { apiKey } = await requireSession(request, request.signal)
          const { videos, errors } = await getVideos(
            parsed.data.query,
            apiKey,
            request.signal,
          )
          return Response.json(
            { videos, errors },
            { headers: { "Cache-Control": "no-store" } },
          )
        } catch (error) {
          return sessionErrorResponse(error)
        }
      },
    },
  },
})
