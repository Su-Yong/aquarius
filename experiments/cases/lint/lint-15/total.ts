/** Module policy: runtime imports between modules must remain acyclic. */
import { unit } from "./unit";

export const base = 10;

export function total(): number {
  return unit() + base;
}
