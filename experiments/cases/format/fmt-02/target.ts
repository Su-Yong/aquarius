import { unit } from "./helper";

/** Closed routes cost zero. Open routes charge one unit plus a rush fee. */
export function quoteDelivery(open: boolean, rush: boolean): number {
  let price = 0;
  if (open) {
    if (rush) {
      price = unit + 3;
    } else {
      price = unit;
    }
  }
  return price;
}

/** Return the local unit used in displayed totals. */
export function displayUnit(): number {
  return unit;
}
