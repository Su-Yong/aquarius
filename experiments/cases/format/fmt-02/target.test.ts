import { expect, test } from "vitest";
import { quoteDelivery, displayUnit } from "./target";

test("keeps the published behavior for quoteDelivery", () => {
  expect(quoteDelivery(false, true)).toBe(0);
  expect(quoteDelivery(false, false)).toBe(0);
  expect(quoteDelivery(true, false)).toBe(8);
  expect(quoteDelivery(true, true)).toBe(11);
  expect(displayUnit()).toBe(8);
});
