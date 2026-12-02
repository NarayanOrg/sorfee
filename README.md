# Sorfee

Describe a product or paste a marketplace link. Sorfee searches TikTok Shop,
AliExpress, Alibaba, Amazon and Xianyu, ranks the live results by opportunity,
drafts a video script in the tone and length you pick (with an audience and
language), finds viral reference videos on TikTok, YouTube and Instagram, and
estimates margin. Compare up to three products side by side.

No accounts, no database, no background jobs. Sorfee never stores searches on
the server; recent queries stay in your browser. Your AIsa API key lives only in
an HttpOnly cookie on the server that runs the app.

## Stack

- [TanStack Start](https://tanstack.com/start) + React 19
- [shadcn/ui](https://ui.shadcn.com/) and Tailwind CSS v4
- [Motion](https://motion.dev/) for small enter/hover animations
- [Zod](https://zod.dev/) for every input and API response
- [zustand](https://zustand.docs.pmnd.rs/) for search state
- [AIsa](https://aisa.one) for marketplace data and the script model

## Getting started

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000, click **Connect AIsa**, and paste your own API key.
Create one at [console.aisa.one/api-keys](https://console.aisa.one/api-keys).

### Deploying to Vercel

The app builds with [Nitro](https://nitro.build/), which Vercel detects as a
TanStack Start app. `vercel.json` pins the framework preset. Import the repo or
run `vercel`, confirm the Node.js version (22+), and deploy. There are no
environment variables to set: every visitor supplies their own AIsa key.

Vercel Web Analytics is mounted in the root layout. Enable it once under the
project's **Analytics** tab; it is cookieless and does not receive search text
or API keys.

### How auth works

- The key is sent once to `POST /api/session`, verified with AIsa's free
  `GET /v1/credits/balance`, and stored in an `HttpOnly`, `SameSite=Strict`
  cookie (30 days, `Secure` on HTTPS).
- Every search, script and video request reads the cookie and re-verifies the
  key with AIsa before doing any paid work.
- The browser never sees the key: it is not in the page, local storage, or a
  client-readable cookie. **Disconnect** in the key dialog clears it.
- No key ever goes in `.env` or the repo.

Because each visitor uses their own key, a public deployment does not spend the
owner's balance. Put the app behind HTTPS; the cookie is only marked `Secure`
when the request arrives over HTTPS.

## Scripts

```bash
pnpm dev             # dev server
pnpm build           # production build
pnpm test            # unit tests (parsing, URL allowlist, scoring, videos, filters, margin)
pnpm typecheck       # tsc --noEmit
pnpm lint            # eslint
```

## How a search works

1. The input is trimmed to 500 characters. If it contains a link, the host must
   be an allowlisted marketplace. Sorfee reads only that page's title and never
   fetches arbitrary links.
2. Pick any subset of the five source adapters; the selected ones run in
   parallel. The result slider sets how many ranked products to keep (5-20).
3. Results stream back as NDJSON, so each source fills in as it finishes instead
   of waiting for the slowest one.
4. Products are scored on demand, momentum, room to enter and price headroom.
   Missing signals are excluded and the remaining weights are renormalized, so
   an unknown value is never treated as zero. The requested number of ranked
   products is shown.
5. Script and reference-video generation only run when you click their buttons,
   and both stay cached while you open other products. A new full search clears
   the cache.
6. Filters (source, price, rating) and sorting run in the browser on the ranked
   results. Nothing extra is fetched.
7. A search is written to `?q=` so a link is shareable and a refresh reruns it
   once your key is known. The last 10 queries are kept in your browser only.
8. The margin calculator estimates profit per sale from a cost, sell price,
   shipping, and platform fee. The cost field starts at the cheapest price from
   another source in the same search.

Rough AIsa cost per action: search ~$0.01-$0.09 depending on the sources you
select, script ~$0.02, videos ~$0.02. These are estimates and your account
pricing may differ.

## Project layout

```
src/
  routes/                 pages and server routes (/api/session, /api/search, /api/script, /api/videos)
  features/search/        page, cards, details dialog, filters, compare, panels, exports
  features/auth/          API key dialog and session badge
  hooks/                  useSearch, useScript, useVideos
  stores/                 zustand search, session and content caches
  lib/
    schemas.ts            Zod contracts shared by client and server
    constants.ts          sources, limits, costs, score weights, script options
    parse.ts              defensive parsing for untrusted API payloads
    margin.ts             profit and margin math
    recent-searches.ts    browser-local recent queries
    format.ts             number, price and URL formatting
    server/
      session.server.ts   cookie session and AIsa key verification
      sources/            one file per marketplace, one shared shape
      search.server.ts    NDJSON orchestration
      videos.server.ts    TikTok, YouTube and Instagram video search
      rank.server.ts      signals and scoring
      link.server.ts      URL allowlist and title resolution
```

## Adding a source

Create a file in `src/lib/server/sources/`, export a `SourceSearch`, and
register it in `sources/index.ts`. Keep the return shape `RawProduct` and
validate it with Zod before it reaches the UI.

## License

MIT — see [LICENSE](LICENSE).
