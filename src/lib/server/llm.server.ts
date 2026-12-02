import { aisaRequest } from "@/lib/server/aisa.server"
import {
  SCRIPT_SYSTEM_PROMPT,
  scriptPrompt,
} from "@/lib/server/prompts.server"
import type { ScriptOptions } from "@/lib/constants"
import {
  readArray,
  readRecord,
  readString,
} from "@/lib/parse"
import {
  scriptResultSchema,
  type RankedProduct,
  type ScriptResult,
} from "@/lib/schemas"

function contentFromMessage(value: unknown): string | null {
  if (typeof value === "string") return value

  if (Array.isArray(value)) {
    const text = value
      .map((part) => {
        if (typeof part === "string") return part
        const record = readRecord(part)
        return record ? readString(record.text) : null
      })
      .filter(Boolean)
      .join(" ")
    return text || null
  }

  const record = readRecord(value)
  return record ? readString(record.text) : null
}

function extractContent(payload: unknown): string | null {
  const root = readRecord(payload)
  if (!root) return null

  const data = readRecord(root.data)
  const choices =
    readArray(root.choices).length > 0
      ? readArray(root.choices)
      : readArray(data?.choices)
  const first = readRecord(choices[0])

  return (
    contentFromMessage(readRecord(first?.message)?.content) ??
    contentFromMessage(first?.text) ??
    readString(root.output_text) ??
    readString(data?.output_text)
  )
}

function parseJsonObject(text: string): unknown {
  const withoutFences = text
    .replace(/```(?:json)?/gi, "")
    .replace(/```/g, "")
    .trim()

  const start = withoutFences.indexOf("{")
  const end = withoutFences.lastIndexOf("}")
  if (start < 0 || end <= start) return null

  try {
    return JSON.parse(withoutFences.slice(start, end + 1)) as unknown
  } catch {
    return null
  }
}

function normalizeHashtags(value: string[]): string[] {
  return value
    .map((tag) => tag.trim().replace(/\s+/g, ""))
    .filter(Boolean)
    .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`))
    .slice(0, 15)
}

function fallbackScript(
  product: RankedProduct,
  lengthSeconds: number,
): ScriptResult {
  const title = product.title.replace(/\s+/g, " ").trim().slice(0, 120)
  const third = Math.round(lengthSeconds / 3)

  return {
    hook: `Here is the honest take on ${title}.`,
    script: `If you have been seeing ${title} everywhere, here is the quick version. Look at what you actually get, check the current price and reviews yourself, and compare it with the alternatives before you buy. It is a practical pick if the details match what you need. Skip it if the listing is vague or the numbers do not add up. Save this so you can compare later.`,
    shots: [
      { time: "0-3s", shot: "Close-up of the product in use" },
      { time: `3-${third}s`, shot: "Show the product from two angles" },
      {
        time: `${third}-${lengthSeconds - third}s`,
        shot: "Point out the details a buyer should check",
      },
      {
        time: `${lengthSeconds - third}-${lengthSeconds}s`,
        shot: "Return to the product and a simple call to action",
      },
    ],
    caption: `A quick, honest look at ${title}. Check the details before you buy.`,
    hashtags: ["#productfinds", "#shopping", "#buyingtips"],
    ideas: [
      "Show the product next to a common alternative.",
      "Film a first-impression unboxing with no claims.",
      "Compare the listing details with what arrived.",
    ],
    generatedBy: "fallback",
  }
}

export async function generateScript(
  product: RankedProduct,
  options: ScriptOptions,
  apiKey: string,
): Promise<ScriptResult> {
  let text: string | null = null

  try {
    const payload = await aisaRequest("/apis/v1/parallel/chat/completions", {
      method: "POST",
      apiKey,
      body: JSON.stringify({
        model: "lite",
        messages: [
          { role: "system", content: SCRIPT_SYSTEM_PROMPT },
          { role: "user", content: scriptPrompt(product, options) },
        ],
        response_format: { type: "json_object" },
      }),
    })
    text = extractContent(payload)
  } catch {
    return fallbackScript(product, options.lengthSeconds)
  }

  if (!text) return fallbackScript(product, options.lengthSeconds)

  const json = parseJsonObject(text)
  if (!json) return fallbackScript(product, options.lengthSeconds)

  const parsed = scriptResultSchema.safeParse(json)
  if (!parsed.success) return fallbackScript(product, options.lengthSeconds)

  return {
    ...parsed.data,
    hashtags: normalizeHashtags(parsed.data.hashtags),
    generatedBy: "ai",
  }
}
