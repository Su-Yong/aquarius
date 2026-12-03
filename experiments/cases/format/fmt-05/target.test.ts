import { expect, test } from "vitest";
import { areaCode, displayUnit } from "./target";

test("keeps the published behavior for areaCode", () => {
  expect(areaCode("north")).toBe(10);
  expect(areaCode("south")).toBe(20);
  expect(areaCode("east")).toBe(30);
  expect(areaCode("constructor")).toBe(0);
  expect(areaCode("unknown")).toBe(0);
  expect(displayUnit()).toBe(0);
});
