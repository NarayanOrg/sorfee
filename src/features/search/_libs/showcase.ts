export type ShowcaseVideo = {
  id: string
  title: string
  thumbnail: string
}

// Sourced once with AIsa's public TikTok and YouTube search, then stored locally
// so the hero wall loads without a key and without another paid call.
export const TIKTOK_SHOWCASE: ShowcaseVideo[] = [
  {
    id: "7704685236583501089",
    title: "Watch this mess vanish in one second",
    thumbnail: "/showcase/tiktok-7704685236583501089.jpg",
  },
  {
    id: "7684324362593258782",
    title: "They really cooked with this outlet extender",
    thumbnail: "/showcase/tiktok-7684324362593258782.jpg",
  },
  {
    id: "7704642505480129822",
    title: "The must-have everyone links in their bio",
    thumbnail: "/showcase/tiktok-7704642505480129822.jpg",
  },
  {
    id: "7694890155978640654",
    title: "You deserve the most beautiful coffee cup",
    thumbnail: "/showcase/tiktok-7694890155978640654.jpg",
  },
  {
    id: "7706856076859313429",
    title: "Take your music anywhere",
    thumbnail: "/showcase/tiktok-7706856076859313429.jpg",
  },
  {
    id: "7705045648176991501",
    title: "Didn't expect it had a second form",
    thumbnail: "/showcase/tiktok-7705045648176991501.jpg",
  },
  {
    id: "7703237499157630222",
    title: "Your road trips need this comfort upgrade",
    thumbnail: "/showcase/tiktok-7703237499157630222.jpg",
  },
  {
    id: "7699152034007682326",
    title: "Best Christmas gift idea",
    thumbnail: "/showcase/tiktok-7699152034007682326.jpg",
  },
]

export const YOUTUBE_SHOWCASE: ShowcaseVideo[] = [
  {
    id: "cwcdGBmqd5E",
    title: "I Bought Satisfying Viral TikTok Beauty Products",
    thumbnail: "/showcase/youtube-cwcdGBmqd5E.jpg",
  },
  {
    id: "TtA8UPLg2Ag",
    title: "TikTok Made Me Buy It",
    thumbnail: "/showcase/youtube-TtA8UPLg2Ag.jpg",
  },
  {
    id: "j_CTObMJ2G0",
    title: "Things TikTok Made Me Buy",
    thumbnail: "/showcase/youtube-j_CTObMJ2G0.jpg",
  },
  {
    id: "Ih8oKtEj5QU",
    title: "I Bought the 5 Most Viral TikTok Products",
    thumbnail: "/showcase/youtube-Ih8oKtEj5QU.jpg",
  },
  {
    id: "Amup_dmSFco",
    title: "Amazon Must Haves That TikTok Made Me Buy",
    thumbnail: "/showcase/youtube-Amup_dmSFco.jpg",
  },
  {
    id: "b1tBDYKlMpk",
    title: "Cool Gadgets TikTok Made Me Buy",
    thumbnail: "/showcase/youtube-b1tBDYKlMpk.jpg",
  },
  {
    id: "Ea1A1PLzM70",
    title: "TikTok Made Me Buy It: Haul and Testing",
    thumbnail: "/showcase/youtube-Ea1A1PLzM70.jpg",
  },
  {
    id: "ylOKg_btviA",
    title: "TikTok Made Me Buy It with Kamri Noel",
    thumbnail: "/showcase/youtube-ylOKg_btviA.jpg",
  },
]

export function embedUrl(platform: "tiktok" | "youtube", id: string): string {
  return platform === "tiktok"
    ? `https://www.tiktok.com/embed/v2/${id}?lang=en`
    : `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`
}