/** Return sorted prices. Preserve the caller's order and values. */
export function sortedPrices(prices: number[]): number[] {
  return [...prices].sort((left, right) => left - right);
}
