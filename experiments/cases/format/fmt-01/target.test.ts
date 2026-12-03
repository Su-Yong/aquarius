import { expect, test } from "vitest";
import { priceTicket, displayUnit } from "./target";

test("keeps the published behavior for priceTicket", () => {
  expect(priceTicket(true, false)).toBe(0);
  expect(priceTicket(true, true)).toBe(0);
  expect(priceTicket(false, false)).toBe(20);
  expect(priceTicket(false, true)).toBe(10);
  expect(displayUnit()).toBe(20);
});
