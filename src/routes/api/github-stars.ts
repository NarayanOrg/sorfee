import { createFileRoute } from "@tanstack/react-router"

const REPO = "NarayanOrg/sorfee"
const CACHE = "public, s-maxage=3600, stale-while-revalidate=86400"

export const Route = createFileRoute("/api/github-stars")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const response = await fetch(`https://api.github.com/repos/${REPO}`, {
            headers: {
              Accept: "application/vnd.github+json",
              "User-Agent": "sorfee",
            },
          })

          if (!response.ok) {
            return Response.json(
              { stars: null },
              { headers: { "Cache-Control": CACHE } },
            )
          }

          const payload: unknown = await response.json()
          const stars =
            payload &&
            typeof payload === "object" &&
            "stargazers_count" in payload &&
            typeof payload.stargazers_count === "number"
              ? payload.stargazers_count
              : null

          return Response.json(
            { stars },
            { headers: { "Cache-Control": CACHE } },
          )
        } catch {
          return Response.json(
            { stars: null },
            { headers: { "Cache-Control": "no-store" } },
          )
        }
      },
    },
  },
})