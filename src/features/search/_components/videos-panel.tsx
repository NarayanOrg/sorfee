import {
  ArrowUpRightIcon,
  ImageOffIcon,
  PlayIcon,
  RefreshCwIcon,
  SparklesIcon,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import {
  ESTIMATED_VIDEOS_COST,
  VIDEO_PLATFORMS,
  VIDEO_PLATFORM_LABELS,
} from "@/lib/constants"
import { formatCount, formatDuration, safeUrl } from "@/lib/format"
import type { Video } from "@/lib/schemas"
import type { DisplayProduct } from "@/hooks/use-search"
import { useVideos } from "@/hooks/use-videos"

function statsOf(video: Video): string[] {
  return [
    video.views !== null ? `${formatCount(video.views)} views` : null,
    video.likes !== null ? `${formatCount(video.likes)} likes` : null,
    video.comments !== null ? `${formatCount(video.comments)} comments` : null,
    video.durationSeconds !== null
      ? formatDuration(video.durationSeconds)
      : null,
  ].filter((item): item is string => Boolean(item))
}

function VideoCard({ video }: { video: Video }) {
  const href = safeUrl(video.url)
  const thumbnail = safeUrl(video.thumbnail)
  const stats = statsOf(video)

  const body = (
    <>
      <span className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="size-full object-cover"
          />
        ) : (
          <ImageOffIcon
            className="size-5 text-muted-foreground"
            aria-hidden="true"
          />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-sm leading-snug">
          {video.title || "Untitled video"}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          {video.author && <span>@{video.author}</span>}
          {stats.map((stat) => (
            <span key={stat}>{stat}</span>
          ))}
          {href && <ArrowUpRightIcon className="size-3" aria-hidden="true" />}
        </span>
      </span>
    </>
  )

  const className =
    "flex gap-3 rounded-lg border p-2.5 transition-colors hover:bg-muted/50"

  return (
    <li>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className={className}
        >
          {body}
        </a>
      ) : (
        <div className={className}>{body}</div>
      )}
    </li>
  )
}

export function VideosPanel({ product }: { product: DisplayProduct }) {
  const { videos, errors, status, error, load } = useVideos(product)
  const loading = status === "loading"
  const failed = VIDEO_PLATFORMS.filter((platform) => errors[platform])

  if (videos === null) {
    return (
      <div className="space-y-3">
        <Empty className="border py-10">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PlayIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Viral videos</EmptyTitle>
            <EmptyDescription>
              Search TikTok, YouTube and Instagram for the most-watched videos
              about this product, with views, likes and comments.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => void load()} disabled={loading}>
              {loading ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <SparklesIcon data-icon="inline-start" />
              )}
              {loading ? "Loading…" : "Load videos"}
              <span className="text-xs opacity-70">
                ~${ESTIMATED_VIDEOS_COST.toFixed(2)}
              </span>
            </Button>
          </EmptyContent>
        </Empty>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Could not load videos</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
    )
  }

  const groups = VIDEO_PLATFORMS.map((platform) => ({
    platform,
    items: videos.filter((video) => video.platform === platform),
  })).filter((group) => group.items.length > 0)

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <section key={group.platform} className="space-y-2">
          <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {VIDEO_PLATFORM_LABELS[group.platform]}
          </h3>
          <ul className="space-y-2">
            {group.items.map((video) => (
              <VideoCard key={`${video.platform}:${video.id}`} video={video} />
            ))}
          </ul>
        </section>
      ))}

      {groups.length === 0 && (
        <Empty className="border py-10">
          <EmptyHeader>
            <EmptyTitle>No videos found</EmptyTitle>
            <EmptyDescription>
              None of the three platforms returned a video for this product.
              Try a broader title or another product.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {failed.length > 0 && (
        <Alert>
          <AlertTitle>Some platforms did not respond</AlertTitle>
          <AlertDescription>
            {failed
              .map(
                (platform) =>
                  `${VIDEO_PLATFORM_LABELS[platform]}: ${errors[platform]}`,
              )
              .join(" ")}
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Could not load videos</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Separator />
      <Button
        variant="outline"
        size="sm"
        onClick={() => void load(true)}
        disabled={loading}
      >
        {loading ? (
          <RefreshCwIcon className="animate-spin" data-icon="inline-start" />
        ) : (
          <RefreshCwIcon data-icon="inline-start" />
        )}
        {loading ? "Reloading…" : "Reload videos"}
        <span className="text-xs opacity-70">
          ~${ESTIMATED_VIDEOS_COST.toFixed(2)}
        </span>
      </Button>
    </div>
  )
}
