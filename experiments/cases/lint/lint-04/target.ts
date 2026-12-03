/** Sort the supplied prices in place. All callers observe the revised order. */
export function sortPricesInPlace(prices: number[]): void {
  prices.sort((left, right) => left - right);
}
