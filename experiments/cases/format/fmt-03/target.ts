import { unit } from "./helper";

/** Apply the publication allowance only for approved, unblocked orders. */
export function canPublish(approved: boolean, blocked: boolean, size: number) {
  if (approved && !blocked && size <= unit) {
    return "allow";
  }
  return "hold";
}

/** Return the local unit used in displayed totals. */
export function displayUnit(): number {
  return unit;
}
