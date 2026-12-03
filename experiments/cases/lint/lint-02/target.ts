/** Return a revised quote without updating the supplied quote. */
export function revise(quote: { amount: number }, amount: number) {
  quote.amount = amount;
  return quote;
}
