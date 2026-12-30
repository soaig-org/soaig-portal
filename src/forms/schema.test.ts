import { describe, expect, it } from "vitest";
import type { JsonSchema } from "../api/types";
import {
  alternativeTo,
  emptyValue,
  isSwitchable,
  joinPath,
  labelOf,
  problemsAt,
  type Widget,
  widgetOf,
  withProperty,
} from "./schema";

describe("widgetOf", () => {
  it.each<[Widget, JsonSchema]>([
    ["select", { enum: ["a"] }],
    ["choices", { enum: ["a"], "x-soaig-choices": [{ value: "a", label: "A" }] }],
    ["checkbox", { type: "boolean" }],
    ["number", { type: "integer" }],
    ["text", { type: "string", pattern: "^/" }],
    ["textarea", { type: "string", contentMediaType: "text/plain" }],
    ["textarea", { type: "string", pattern: "^-----BEGIN PUBLIC KEY-----" }],
    ["countries", { type: "array", items: { type: "string", format: "country" } }],
    ["date", { type: "string", format: "date-time" }],
    ["checkboxes", { type: "array", items: { enum: ["a"] } }],
    ["checkboxes", { type: "array", items: { type: "string", format: "http-method" } }],
    ["list", { type: "array", items: { type: "string" } }],
    ["rows", { type: "array", items: { type: "object" } }],
    ["json", { type: "array" }],
    ["group", { type: "object", properties: {} }],
    ["pairs", { type: "object", additionalProperties: { type: "string" } }],
    ["pairs", { type: "object", additionalProperties: { type: "array", items: { type: "string" } } }],
    ["json", { type: "object", additionalProperties: true }],
    ["json", { type: "object", additionalProperties: { type: "object" } }],
    ["json", {}],
  ])("chooses %s", (widget, schema) => expect(widgetOf(schema)).toBe(widget));
});

it("switches on and off only the optional groups without default", () => {
  const group: JsonSchema = { type: "object", properties: {} };
  expect(isSwitchable(group, false)).toBe(true);
  expect(isSwitchable(group, true)).toBe(false);
  expect(isSwitchable({ ...group, default: {} }, false)).toBe(false);
});

it("writes readable labels", () => {
  expect(labelOf("strip_path")).toBe("Strip path");
});

it("starts a new row with the choices that are required", () => {
  const items: JsonSchema = {
    type: "object",
    required: ["window", "limit", "unit"],
    properties: {
      window: { enum: ["second"] },
      limit: { type: "integer" },
      unit: { enum: ["a", "b"], default: "b" },
    },
  };
  expect(emptyValue(items)).toEqual({ window: "second", unit: "b" });
  expect(emptyValue({ type: "string" })).toBeUndefined();
});

describe("withProperty", () => {
  it("keeps the order", () => {
    expect(Object.keys(withProperty({ a: 1, b: 2 }, "a", 3))).toEqual(["a", "b"]);
  });

  it("adds and removes", () => {
    expect(withProperty({ a: 1 }, "b", 2)).toEqual({ a: 1, b: 2 });
    expect(withProperty({ a: 1, b: 2 }, "b", undefined)).toEqual({ a: 1 });
  });
});

it("finds the problems of a field", () => {
  const path = joinPath("", "limits", 0, "window");
  expect(path).toBe("limits.0.window");
  const problems = [
    { path, message: "is wrong" },
    { path: `${path}.0`, message: "item" },
    { message: "other" },
  ];
  expect(problemsAt(problems, path, { type: "array", items: { type: "string" } })).toEqual([
    "is wrong",
    "item",
  ]);
  // The rows have fields, which show their own problems.
  expect(problemsAt(problems, path, { type: "array", items: { type: "object" } })).toEqual(["is wrong"]);
});

describe("alternativeTo", () => {
  const properties = { a: {}, b: {}, c: {} };
  const choices = (...groups: string[][]) => groups.map((required) => ({ required }));

  it("finds the other choice", () => {
    expect(alternativeTo("a", { properties, anyOf: choices(["a"], ["b"]) })).toBe("b");
    expect(alternativeTo("b", { properties, oneOf: choices(["a"], ["b"]) })).toBe("a");
  });

  it.each<[string, JsonSchema]>([
    ["no choice", { properties }],
    ["a choice between other properties", { properties, anyOf: choices(["b"], ["c"]) }],
    ["three choices", { properties, anyOf: choices(["a"], ["b"], ["c"]) }],
    ["groups of properties", { properties, anyOf: choices(["a", "c"], ["b"]) }],
    ["a choice that the form hides", { properties: { a: {} }, anyOf: choices(["a"], ["b"]) }],
  ])("finds nothing with %s", (_, schema) => {
    expect(alternativeTo("a", schema)).toBeUndefined();
  });
});
