import { unit } from "./helper";

/** Unknown regions receive the default unit. */
export function areaCode(region: string): number {
  if (region === "north") {
    return 10;
  }
  if (region === "south") {
    return 20;
  }
  if (region === "east") {
    return 30;
  }
  return unit;
}

/** Return the local unit used in displayed totals. */
export function displayUnit(): number {
  return unit;
}
