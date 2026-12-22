import { expect, it } from "vitest";
import { differences } from "./differences";

it("finds the fields that differ, at any depth", () => {
  const before = { host: "a", port: 80, config: { limits: [{ limit: 5 }], tags: [] } };
  const after = { host: "a", port: 81, config: { limits: [{ limit: 5 }, { limit: 9 }] } };
  expect(differences(before, after)).toEqual([
    { path: "port", before: "80", after: "81" },
    { path: "config.tags", before: "[]", after: undefined },
    { path: "config.limits.1.limit", before: undefined, after: "9" },
  ]);
});

it("shows every field of an object that appears or disappears", () => {
  expect(differences(undefined, { on: true })).toEqual([{ path: "on", before: undefined, after: "true" }]);
  expect(differences({ on: null }, undefined)).toEqual([{ path: "on", before: "null", after: undefined }]);
});
