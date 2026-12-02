const ALLOWED_DOMAIN_SUFFIXES = [
  "tiktok.com",
  "aliexpress.com",
  "aliexpress.us",
  "alibaba.com",
  "goofish.com",
  "amzn.to",
  "m.tb.cn",
  "2.taobao.com",
]

const AMAZON_HOST = /^(?:[a-z0-9-]+\.)*amazon\.[a-z]{2,3}(?:\.[a-z]{2})?$/

const MAX_HTML_BYTES = 250_000

export class LinkError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "LinkError"
  }
}

export function isAllowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "")
  if (AMAZON_HOST.test(host)) return true
  return ALLOWED_DOMAIN_SUFFIXES.some(
    (domain) => host === domain || host.endsWith(`.${domain}`),
  )
}

export function extractFirstUrl(input: string): string | null {
  const match = input.match(/https?:\/\/[^\s<>"']+/i)
  return match ? match[0].replace(/[),.;!?]+$/, "") : null
}

function decodeEntities(value: string): string {
  const named: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
  }

  return value.replace(
    /&(#x?[0-9a-f]+|[a-z]+);/gi,
    (full, entity: string) => {
      if (entity.startsWith("#x") || entity.startsWith("#X")) {
        const code = Number.parseInt(entity.slice(2), 16)
        return Number.isFinite(code) ? String.fromCodePoint(code) : full
      }
      if (entity.startsWith("#")) {
        const code = Number.parseInt(entity.slice(1), 10)
        return Number.isFinite(code) ? String.fromCodePoint(code) : full
      }
      return named[entity.toLowerCase()] ?? full
    },
  )
}

export function cleanPageTitle(value: string): string | null {
  const cleaned = decodeEntities(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s*[|\-–]\s*(AliExpress|Amazon\.[a-z.]+|TikTok Shop|闲鱼|Goofish).*$/i, "")
    .trim()

  if (!cleaned || cleaned.length < 3) return null
  if (/^(aliexpress|amazon|tiktok shop|goofish|xianyu)$/i.test(cleaned)) {
    return null
  }
  return cleaned.slice(0, 200)
}

function extractTitle(html: string): string | null {
  const og = html.match(
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
  )
  const ogReversed = html.match(
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i,
  )
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)

  for (const candidate of [og?.[1], ogReversed?.[1], title?.[1]]) {
    const cleaned = candidate ? cleanPageTitle(candidate) : null
    if (cleaned) return cleaned
  }
  return null
}

async function readCappedText(response: Response): Promise<string | null> {
  const contentType = response.headers.get("content-type") ?? ""
  if (!contentType.includes("text/html")) return null

  const declared = Number(response.headers.get("content-length") ?? "0")
  if (declared > MAX_HTML_BYTES) return null

  const reader = response.body?.getReader()
  if (!reader) return null

  const decoder = new TextDecoder()
  let text = ""
  let bytes = 0

  try {
    while (bytes < MAX_HTML_BYTES) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      text += decoder.decode(value, { stream: true })
    }
  } finally {
    reader.releaseLock()
  }

  return text
}

async function fetchPageTitle(url: URL, hop = 0): Promise<string | null> {
  if (hop > 2) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12_000)

  try {
    const response = await fetch(url, {
      redirect: "manual",
      signal: controller.signal,
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent":
          "Mozilla/5.0 (compatible; SorfeeBot/1.0; +https://github.com/)",
      },
    })

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location")
      if (!location) return null
      const next = new URL(location, url)
      if (
        !isAllowedHost(next.hostname) ||
        (next.protocol !== "https:" && next.protocol !== "http:")
      ) {
        return null
      }
      return fetchPageTitle(next, hop + 1)
    }

    if (!response.ok) return null
    const html = await readCappedText(response)
    return html ? extractTitle(html) : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function fallbackQuery(url: URL): string {
  const segments = url.pathname
    .split("/")
    .map((segment) => decodeURIComponent(segment))
    .filter(Boolean)
    .map((segment) => segment.replace(/\.(html?|php|aspx?)$/i, ""))
    .map((segment) => segment.replace(/[-_]+/g, " "))
    .filter((segment) => /[a-z]/i.test(segment))

  const words = segments.slice(-2).join(" ").trim()
  return (words || url.hostname).slice(0, 200)
}

export type ResolvedInput = {
  query: string
  note: string | null
  sourceUrl: string | null
}

export async function resolveSearchInput(
  input: string,
  signal?: AbortSignal,
): Promise<ResolvedInput> {
  const normalized = input.replace(/\s+/g, " ").trim()
  const rawUrl = extractFirstUrl(normalized)

  if (!rawUrl) {
    return { query: normalized, note: null, sourceUrl: null }
  }

  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    throw new LinkError("That link is not a valid URL.")
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new LinkError("Only http and https links are supported.")
  }
  if (url.username || url.password) {
    throw new LinkError("Links with embedded credentials are not supported.")
  }
  if (url.port && url.port !== "80" && url.port !== "443") {
    throw new LinkError("Links with custom ports are not supported.")
  }
  if (!isAllowedHost(url.hostname)) {
    throw new LinkError(
      "That site is not supported. Paste a TikTok Shop, AliExpress, Alibaba, Amazon or Xianyu link, or describe the product instead.",
    )
  }
  if (signal?.aborted) throw new LinkError("Search cancelled.")

  const title = await fetchPageTitle(url)
  const query = title ?? fallbackQuery(url)

  return {
    query,
    note: title
      ? "Read the product title from your link. Searching all five sources."
      : "Could not read that link's title. Searching with the link text instead — a short product description usually works better.",
    sourceUrl: url.toString(),
  }
}
