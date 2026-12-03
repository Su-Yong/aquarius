import { unit } from "./helper";

/** A blocked ticket costs zero. Members pay half the standard unit. */
export function priceTicket(blocked: boolean, member: boolean): number {
  let price = 0;
  if (!blocked) {
    if (member) {
      price = unit / 2;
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
