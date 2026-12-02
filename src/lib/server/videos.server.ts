import {
  MAX_VIDEOS_PER_PLATFORM,
  VIDEO_PLATFORMS,
  type VideoPlatform,
} from "@/lib/constants"
import { aisaRequest, errorMessage } from "@/lib/server/aisa.server"
import {
  firstNumber,
  firstString,
  readArray,
  readNumber,
  readRecord,
  readString,
} from "@/lib/parse"
import { videoSchema, type Video, type VideoErrors } from "@/lib/schemas"

export type VideoResults = {
  videos: Video[]
  errors: VideoErrors
}

function parseClock(value: unknown): number | null {
  const text = readString(value, 40)
  if (!text) return null

  const parts = text.split(":").map((part) => Number(part.trim()))
  if (!parts.length || parts.some((part) => !Number.isFinite(part) || part < 0)) {
    return null
  }

  return parts.reduce((total, part) => total * 60 + part, 0)
}

function video(entry: unknown): Video | null {
  const parsed = videoSchema.safeParse(entry)
  return parsed.success ? parsed.data : null
}

export function parseTiktokVideos(payload: unknown): Video[] {
  const data = readRecord(readRecord(payload)?.data)
  return readArray(data?.videos).flatMap((entry) => {
    const item = readRecord(entry)
    if (!item) return []

    const id = readString(item.id, 300)
    if (!id) return []

    const stats = readRecord(item.stats) ?? {}
    const author = readRecord(readRecord(item.details)?.author)
    const durationMs = readNumber(item.durationMs)

    const parsed = video({
      id,
      platform: "tiktok",
      title: readString(item.caption, 500),
      url: readString(item.url, 2000),
      thumbnail: readString(item.thumbnailUrl, 2000),
      author: firstString(author?.uniqueId, author?.nickname),
      views: readNumber(stats.views),
      likes: readNumber(stats.likes),
      comments: readNumber(stats.comments),
      durationSeconds:
        durationMs === null ? null : Math.round(durationMs / 1000),
    })

    return parsed ? [parsed] : []
  })
}

export function parseYoutubeVideos(payload: unknown): Video[] {
  const root = readRecord(payload)
  const sections = readArray(root?.sections).flatMap(
    (section) => readArray(readRecord(section)?.videos),
  )

  return [...readArray(root?.videos), ...sections].flatMap((entry) => {
    const item = readRecord(entry)
    if (!item) return []

    const link = readString(item.link, 2000)
    const id =
      readString(item.id, 300) ??
      link?.match(/[?&]v=([A-Za-z0-9_-]{1,20})/)?.[1] ??
      null
    if (!id) return []

    const thumbnail = readRecord(item.thumbnail)

    const parsed = video({
      id,
      platform: "youtube",
      title: readString(item.title, 500),
      url: link,
      thumbnail: firstString(thumbnail?.static, thumbnail?.rich),
      author: readString(readRecord(item.channel)?.name, 120),
      views: readNumber(item.views),
      likes: null,
      comments: null,
      durationSeconds: parseClock(item.length),
    })

    return parsed ? [parsed] : []
  })
}

export function parseInstagramVideos(payload: unknown): Video[] {
  const root = readRecord(payload)
  const reels =
    readArray(root?.reels).length > 0
      ? readArray(root?.reels)
      : readArray(readRecord(root?.data)?.reels)

  return reels.flatMap((entry) => {
    const item = readRecord(entry)
    if (!item) return []

    const url = readString(item.url, 2000)
    const id = firstString(item.shortcode, item.id) ?? url
    if (!id) return []

    const parsed = video({
      id,
      platform: "instagram",
      title: readString(item.caption, 500),
      url,
      thumbnail: firstString(
        item.thumbnail_url,
        item.thumbnail,
        readRecord(item.thumbnail)?.url,
      ),
      author: firstString(readRecord(item.owner)?.username, item.owner),
      views: firstNumber(
        item.video_view_count,
        item.video_play_count,
        item.view_count,
      ),
      likes: firstNumber(item.like_count, item.likes),
      comments: firstNumber(item.comment_count, item.comments),
      durationSeconds: firstNumber(item.video_duration, item.duration),
    })

    return parsed ? [parsed] : []
  })
}

function byViews(a: Video, b: Video): number {
  return (b.views ?? -1) - (a.views ?? -1)
}

function viral(videos: Video[]): Video[] {
  const seen = new Set<string>()
  return videos
    .sort(byViews)
    .filter((item) => {
      if (seen.has(item.id)) return false
      seen.add(item.id)
      return true
    })
    .slice(0, MAX_VIDEOS_PER_PLATFORM)
}

export async function getVideos(
  query: string,
  apiKey: string,
  signal?: AbortSignal,
): Promise<VideoResults> {
  const tiktokParams = new URLSearchParams({
    query,
    sortBy: "most-liked",
    region: "US",
  })
  const youtubeParams = new URLSearchParams({
    engine: "youtube",
    q: query,
    gl: "us",
    hl: "en",
  })
  const instagramParams = new URLSearchParams({
    query,
    limit: String(MAX_VIDEOS_PER_PLATFORM),
    page: "1",
  })

  const searches: Record<VideoPlatform, Promise<Video[]>> = {
    tiktok: aisaRequest(`/apis/v1/tiktok/search?${tiktokParams}`, {
      apiKey,
      signal,
    }).then(parseTiktokVideos),
    youtube: aisaRequest(`/apis/v1/youtube/search?${youtubeParams}`, {
      apiKey,
      signal,
    }).then(parseYoutubeVideos),
    instagram: aisaRequest(`/apis/v1/instagram/reels/search?${instagramParams}`, {
      apiKey,
      signal,
    }).then(parseInstagramVideos),
  }

  const settled = await Promise.allSettled(
    VIDEO_PLATFORMS.map((platform) => searches[platform]),
  )

  const videos: Video[] = []
  const errors: VideoErrors = {}

  settled.forEach((result, index) => {
    const platform = VIDEO_PLATFORMS[index]
    if (result.status === "fulfilled") {
      videos.push(...viral(result.value))
    } else {
      errors[platform] = errorMessage(result.reason)
    }
  })

  return { videos, errors }
}
