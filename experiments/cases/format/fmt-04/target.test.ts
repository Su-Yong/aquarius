import { expect, test } from "vitest";
import { scaleValues, displayUnit } from "./target";

test("keeps the published behavior for scaleValues", () => {
  const values = [1, -2, 0];
  expect(scaleValues(values)).toEqual([3, -6, 0]);
  expect(values).toEqual([1, -2, 0]);
  expect(scaleValues([])).toEqual([]);
  const sparse = Array<number>(2);
  sparse[1] = 2;
  const scaled = scaleValues(sparse);
  expect(0 in scaled).toBe(false);
  expect(scaled[1]).toBe(6);
  expect(displayUnit()).toBe(3);
});
