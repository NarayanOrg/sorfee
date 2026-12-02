export type MarginInput = {
  cost: number | null
  sell: number | null
  feePercent: number | null
  shipping: number | null
}

export type MarginResult = {
  fees: number | null
  profit: number | null
  marginPercent: number | null
}

function valid(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value >= 0
}

export function computeMargin(input: MarginInput): MarginResult {
  const { cost, sell, feePercent, shipping } = input

  if (
    !valid(cost) ||
    !valid(sell) ||
    !valid(feePercent) ||
    !valid(shipping) ||
    sell <= 0
  ) {
    return { fees: null, profit: null, marginPercent: null }
  }

  const fees = sell * (feePercent / 100)
  const profit = sell - cost - shipping - fees

  return { fees, profit, marginPercent: (profit / sell) * 100 }
}
