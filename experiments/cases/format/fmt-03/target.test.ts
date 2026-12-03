import { expect, test } from "vitest";
import { canPublish, displayUnit } from "./target";

test("keeps the published behavior for canPublish", () => {
  expect(canPublish(true, false, 4)).toBe("allow");
  expect(canPublish(true, false, 5)).toBe("hold");
  expect(canPublish(false, false, 4)).toBe("hold");
  expect(canPublish(true, true, 4)).toBe("hold");
  expect(displayUnit()).toBe(4);
});
