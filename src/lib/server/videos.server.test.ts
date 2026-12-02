import { describe, expect, it } from "vitest"

import {
  parseInstagramVideos,
  parseTiktokVideos,
  parseYoutubeVideos,
} from "./videos.server"

describe("parseTiktokVideos", () => {
  it("maps public search videos with stats and duration", () => {
    const videos = parseTiktokVideos({
      data: {
        videos: [
          {
            id: "7470969622276164906",
            caption: "This espresso maker fits in a pocket",
            url: "https://www.tiktok.com/@example/video/7470969622276164906",
            thumbnailUrl: "https://example.com/cover.jpg",
            durationMs: 30500,
            stats: { views: 141567, likes: 18651, comments: 152 },
            details: { author: { uniqueId: "example" } },
          },
        ],
      },
    })

    expect(videos).toEqual([
      {
        id: "7470969622276164906",
        platform: "tiktok",
        title: "This espresso maker fits in a pocket",
        url: "https://www.tiktok.com/@example/video/7470969622276164906",
        thumbnail: "https://example.com/cover.jpg",
        author: "example",
        views: 141567,
        likes: 18651,
        comments: 152,
        durationSeconds: 31,
      },
    ])
  })

  it("skips entries without an id", () => {
    expect(parseTiktokVideos({ data: { videos: [{ caption: "x" }] } })).toEqual(
      [],
    )
    expect(parseTiktokVideos(null)).toEqual([])
  })
})

describe("parseYoutubeVideos", () => {
  it("maps flat and sectioned results with clock durations", () => {
    const entry = {
      id: "abc123",
      title: "Portable espresso maker review",
      link: "https://www.youtube.com/watch?v=abc123",
      views: 1500000,
      length: "1:02:03",
      channel: { name: "Gadget Lab" },
      thumbnail: { static: "https://i.ytimg.com/vi/abc123/hq720.jpg" },
    }

    const videos = parseYoutubeVideos({
      videos: [entry],
      sections: [{ videos: [{ ...entry, id: "def456", length: "3:45" }] }],
    })

    expect(videos).toHaveLength(2)
    expect(videos[0]).toMatchObject({
      id: "abc123",
      platform: "youtube",
      views: 1500000,
      author: "Gadget Lab",
      durationSeconds: 3723,
      likes: null,
    })
    expect(videos[1].durationSeconds).toBe(225)
  })
})

describe("parseInstagramVideos", () => {
  it("maps reels and prefers view count over play count", () => {
    const videos = parseInstagramVideos({
      reels: [
        {
          shortcode: "Cx1abc",
          url: "https://www.instagram.com/reel/Cx1abc/",
          caption: "5 kitchen gadgets you need",
          owner: { username: "kitchenfinds" },
          video_view_count: 98000,
          video_play_count: 120000,
          like_count: 4200,
          comment_count: 88,
          video_duration: 27.5,
        },
      ],
    })

    expect(videos).toEqual([
      {
        id: "Cx1abc",
        platform: "instagram",
        title: "5 kitchen gadgets you need",
        url: "https://www.instagram.com/reel/Cx1abc/",
        thumbnail: null,
        author: "kitchenfinds",
        views: 98000,
        likes: 4200,
        comments: 88,
        durationSeconds: 27.5,
      },
    ])
  })
})
