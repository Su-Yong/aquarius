import { expect, test } from "vitest";
import { prepareTotal, displayUnit } from "./target";

test("keeps the published behavior for prepareTotal", () => {
  expect(() => prepareTotal(-1)).toThrow(RangeError);
  expect(prepareTotal(0)).toBe(0);
  expect(prepareTotal(1.4)).toBe(6);
  expect(displayUnit()).toBe(4);
});
