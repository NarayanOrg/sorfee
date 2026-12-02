import { describe, expect, it } from "vitest"

import { parseAlibabaProducts } from "./alibaba"

const record = {
  id: "1601726557593",
  title: "Alpicool Portable Espresso Machine",
  url: "https://www.alibaba.com/product-detail/Alpicool-Portable-Espresso-Machine",
  display_price: "US $24.00-$25.00",
  display_currency: null,
  minimum_order_text: "100 pieces",
  supplier_name: "Beijing Alpicool Technology Co., Ltd.",
  supplier_country: "CN",
}

describe("parseAlibabaProducts", () => {
  it("maps a wholesale offer and reads the first price in a range", () => {
    const [product] = parseAlibabaProducts({ records: [record] })

    expect(product).toMatchObject({
      id: "alibaba:1601726557593",
      platformId: "1601726557593",
      source: "alibaba",
      title: "Alpicool Portable Espresso Machine",
      url: record.url,
      price: 24,
      currency: "USD",
      image: null,
      rating: null,
    })
    expect(product.metrics.sales).toBeNull()
  })

  it("reads a nested data envelope and skips incomplete records", () => {
    const products = parseAlibabaProducts({
      data: { records: [record, { id: "2" }] },
    })

    expect(products).toHaveLength(1)
  })
})