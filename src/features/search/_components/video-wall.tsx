import type { CSSProperties } from "react"
import { useState } from "react"
import { PlayIcon } from "lucide-react"
import { cn } from "cn"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  TIKTOK_SHOWCASE,
  YOUTUBE_SHOWCASE,
  embedUrl,
  type ShowcaseVideo,
} from "../_libs/showcase"

type Platform = "tiktok" | "youtube"

type Selected = { platform: Platform; video: ShowcaseVideo } | null

function ShowcaseCard({
  platform,
  video,
  onOpen,
  interactive = true,
}: {
  platform: Platform
  video: ShowcaseVideo
  onOpen: () => void
  interactive?: boolean
}) {
  const portrait = platform === "tiktok"
  const className = cn(
    "group/card relative block overflow-hidden rounded-xl bg-muted text-left ring-1 ring-foreground/10 outline-none",
    portrait ? "aspect-[9/16] w-36 sm:w-40" : "aspect-video w-64 sm:w-72",
    interactive &&
      "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  )

  const body = (
    <>
      <img
        src={video.thumbnail}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="size-full object-cover transition-transform duration-500 group-hover/card:scale-[1.04]"
      />
      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/10" />
      <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium tracking-wide text-white backdrop-blur-sm">
        {portrait ? "TikTok" : "YouTube"}
      </span>
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex size-10 items-center justify-center rounded-full bg-white/90 text-black shadow-lg transition-transform duration-200 group-hover/card:scale-105">
          <PlayIcon className="size-4 translate-x-px fill-current" />
        </span>
      </span>
      <span
        className={cn(
          "absolute inset-x-0 bottom-0 line-clamp-2 p-2.5 text-left font-medium leading-snug text-white",
          portrait ? "text-xs" : "text-sm",
        )}
      >
        {video.title}
      </span>
    </>
  )

  if (!interactive) {
    return (
      <div className={className} aria-hidden="true">
        {body}
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Play ${video.title} on ${portrait ? "TikTok" : "YouTube"}`}
      className={className}
    >
      {body}
    </button>
  )
}

function ShowcaseRow({
  platform,
  videos,
  direction,
  duration,
  onOpen,
}: {
  platform: Platform
  videos: ShowcaseVideo[]
  direction: "left" | "right"
  duration: string
  onOpen: (video: ShowcaseVideo) => void
}) {
  return (
    <div className="marquee relative">
      <div className="overflow-hidden motion-reduce:overflow-x-auto">
        <div
          className="marquee-track flex w-max"
          data-direction={direction}
          style={{ "--marquee-duration": duration } as CSSProperties}
        >
          {[0, 1].map((copy) => (
            <ul
              key={copy}
              aria-hidden={copy === 1}
              className="flex shrink-0 gap-3 pr-3"
            >
              {videos.map((video) => (
                <li key={`${copy}-${video.id}`}>
                  <ShowcaseCard
                    platform={platform}
                    video={video}
                    interactive={copy === 0}
                    onOpen={() => onOpen(video)}
                  />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-background via-background/75 to-transparent backdrop-blur-[2px] sm:w-24" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-background via-background/75 to-transparent backdrop-blur-[2px] sm:w-24" />
    </div>
  )
}

export function VideoWall() {
  const [selected, setSelected] = useState<Selected>(null)

  function play(platform: Platform, video: ShowcaseVideo) {
    setSelected({ platform, video })
  }

  return (
    <section aria-labelledby="showcase-title" className="mt-12 sm:mt-16">
      <div className="mb-5 text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
          Trending in commerce
        </p>
        <h2
          id="showcase-title"
          className="mt-1 text-xl font-medium tracking-tight sm:text-2xl"
        >
          The videos selling right now
        </h2>
      </div>

      <div className="space-y-3">
        <ShowcaseRow
          platform="tiktok"
          videos={TIKTOK_SHOWCASE}
          direction="left"
          duration="48s"
          onOpen={(video) => play("tiktok", video)}
        />
        <ShowcaseRow
          platform="youtube"
          videos={YOUTUBE_SHOWCASE}
          direction="right"
          duration="64s"
          onOpen={(video) => play("youtube", video)}
        />
      </div>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      >
        <DialogContent
          className={cn(
            "max-h-[92svh] overflow-y-auto p-0",
            selected?.platform === "tiktok"
              ? "w-[92vw] max-w-[22rem]"
              : "w-[94vw] max-w-3xl",
          )}
        >
          {selected && (
            <>
              <div
                className={cn(
                  "w-full bg-black",
                  selected.platform === "tiktok"
                    ? "aspect-[9/16]"
                    : "aspect-video",
                )}
              >
                <iframe
                  src={embedUrl(selected.platform, selected.video.id)}
                  title={selected.video.title}
                  className="size-full"
                  loading="lazy"
                  allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
              <div className="p-3 pr-12">
                <DialogTitle className="text-sm leading-snug">
                  {selected.video.title}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-xs">
                  Playing from{" "}
                  {selected.platform === "tiktok" ? "TikTok" : "YouTube"}.
                </DialogDescription>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}