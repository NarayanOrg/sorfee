import { describe, expect, it } from "vitest"

import { parseCount, parsePrice, readNumber } from "./parse"

describe("parseCount", () => {
  it("reads plain and formatted numbers", () => {
    expect(parseCount(1200)).toBe(1200)
    expect(parseCount("1,234")).toBe(1234)
  })

  it("expands compact marketplace suffixes", () => {
    expect(parseCount("10K+ bought in past month")).toBe(10_000)
    expect(parseCount("2.5m sold")).toBe(2_500_000)
  })

  it("returns null for missing or negative values", () => {
    expect(parseCount(undefined)).toBeNull()
    expect(parseCount(-5)).toBeNull()
    expect(parseCount("no numbers")).toBeNull()
  })
})

describe("parsePrice", () => {
  it("reads currency-prefixed prices", () => {
    expect(parsePrice("$19.99")).toBe(19.99)
    expect(parsePrice("US $1,299.00")).toBe(1299)
  })

  it("accepts decimal commas", () => {
    expect(parsePrice("€12,50")).toBe(12.5)
  })

  it("returns null when no price is present", () => {
    expect(parsePrice("free shipping")).toBeNull()
  })
})

describe("readNumber", () => {
  it("never treats an unknown value as zero", () => {
    expect(readNumber(undefined)).toBeNull()
    expect(readNumber("")).toBeNull()
    expect(readNumber("abc")).toBeNull()
    expect(readNumber(0)).toBe(0)
  })
})
