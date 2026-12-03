import { unit } from "./helper";

/** Scale each supplied value and preserve the input order and empty slots. */
export function scaleValues(values: number[]): number[] {
  return values.map((value) => value * unit);
}

/** Return the local unit used in displayed totals. */
export function displayUnit(): number {
  return unit;
}
