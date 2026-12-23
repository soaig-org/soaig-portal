import { afterEach, expect, it, vi } from "vitest";
import { inMonths } from "./dates";

afterEach(() => vi.useRealTimers());

it.each([
  ["2027-01-15T10:00:00Z", 3, "2027-04-15"],
  ["2027-01-31T10:00:00Z", 1, "2027-02-28"],
  ["2026-12-23T10:00:00Z", 6, "2027-06-23"],
])("from %s, %i months lead to %s", (now, months, day) => {
  vi.useFakeTimers({ now: new Date(now) });
  expect(inMonths(months).slice(0, 10)).toBe(day);
});
