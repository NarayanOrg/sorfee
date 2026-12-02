export const SITE_URL = "https://sorfee.vercel.app"
export const SITE_NAME = "Sorfee"
export const SITE_TITLE = "Sorfee — Find winning products before they peak"
export const SITE_DESCRIPTION =
  "Describe a product or paste a marketplace link. Sorfee ranks live results from TikTok Shop, AliExpress, Alibaba, Amazon and Xianyu, drafts a video script, finds reference videos and estimates margin."

export const SITE_CANONICAL = `${SITE_URL}/`
export const OG_IMAGE = `${SITE_URL}/og.png`
export const OG_IMAGE_ALT =
  "Sorfee product research: a ranked product card beside the headline Find winning products before they peak."

export const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: SITE_CANONICAL,
  description: SITE_DESCRIPTION,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
  isAccessibleForFree: true,
}