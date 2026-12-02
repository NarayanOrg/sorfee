import { describe, expect, it } from "vitest"

import {
  cleanPageTitle,
  extractFirstUrl,
  isAllowedHost,
} from "./link.server"

describe("isAllowedHost", () => {
  it("allows the supported marketplaces and their subdomains", () => {
    expect(isAllowedHost("tiktok.com")).toBe(true)
    expect(isAllowedHost("shop.tiktok.com")).toBe(true)
    expect(isAllowedHost("www.aliexpress.com")).toBe(true)
    expect(isAllowedHost("www.alibaba.com")).toBe(true)
    expect(isAllowedHost("amazon.co.uk")).toBe(true)
    expect(isAllowedHost("smile.amazon.com")).toBe(true)
    expect(isAllowedHost("www.goofish.com")).toBe(true)
    expect(isAllowedHost("m.tb.cn")).toBe(true)
  })

  it("rejects lookalikes and everything else", () => {
    expect(isAllowedHost("eviltiktok.com")).toBe(false)
    expect(isAllowedHost("tiktok.com.evil.dev")).toBe(false)
    expect(isAllowedHost("alibaba.com.evil.dev")).toBe(false)
    expect(isAllowedHost("amazon.evil.dev")).toBe(false)
    expect(isAllowedHost("example.com")).toBe(false)
    expect(isAllowedHost("")).toBe(false)
  })
})

describe("extractFirstUrl", () => {
  it("finds a pasted link and trims trailing punctuation", () => {
    expect(
      extractFirstUrl("check this https://www.amazon.com/dp/B000?th=1, thanks"),
    ).toBe("https://www.amazon.com/dp/B000?th=1")
  })

  it("returns null when there is no link", () => {
    expect(extractFirstUrl("portable espresso maker")).toBeNull()
  })
})

describe("cleanPageTitle", () => {
  it("removes site suffixes and decodes entities", () => {
    expect(cleanPageTitle("Coffee Grinder &amp; Scale | Amazon.com")).toBe(
      "Coffee Grinder & Scale",
    )
  })

  it("rejects empty or generic titles", () => {
    expect(cleanPageTitle("AliExpress")).toBeNull()
    expect(cleanPageTitle("  ")).toBeNull()
  })
})
