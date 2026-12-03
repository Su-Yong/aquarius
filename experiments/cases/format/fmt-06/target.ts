import { unit } from "./helper";

/** Negative quantities fail. Apply the unit before rounding. */
export function prepareTotal(quantity: number): number {
  if (quantity < 0) {
    throw new RangeError("negative quantity");
  }
  const scaled = quantity * unit;
  const rounded = Math.round(scaled);
  return rounded;
}

/** Return the local unit used in displayed totals. */
export function displayUnit(): number {
  return unit;
}
