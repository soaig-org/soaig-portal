import { expect, it } from "vitest";
import { parseText } from "./problems";

const YAML = `format: soaig/v1
services:
  - name: orders
    host: orders.internal
routes:
  - name: orders
    service: orders
    paths:
      - /a
      - b
  - service: orders
cats: []
`;

it.each([
  ["a section", { path: "cats" }, 12],
  ["a field", { entity: "service/orders", path: "host" }, 4],
  ["an item of a list", { entity: "route/orders", path: "paths.1" }, 10],
  ["a missing field, on its object", { entity: "route/orders", path: "hosts" }, 6],
  ["an object", { entity: "route/orders" }, 6],
  ["an object without name", { entity: "routes[1]", path: "name" }, 11],
])("places %s", (_, problem, line) => {
  const placed = parseText(YAML).place({ ...problem, message: "wrong" });
  expect(placed).toMatchObject({ ...problem, message: "wrong", line });
});

it.each([
  { message: "no place" },
  { path: "format.x.y", entity: "key/none", message: "unknown object" },
  { path: "workspace", message: "absent" },
])("keeps a problem without place: $message", (problem) => {
  expect(parseText(YAML).place(problem)).toEqual(problem);
});

it("finds what is not YAML", () => {
  expect(parseText(YAML).syntaxProblems).toEqual([]);
  expect(parseText("a: 1\nb: 2\na: 3\n").syntaxProblems).toEqual([
    { message: "Map keys must be unique", offset: 10, line: 3 },
  ]);
  expect(parseText("a: 1\nb: [1, 2\nc: 3\n").syntaxProblems[0]?.line).toBeGreaterThan(1);
});

it("accepts the JSON style that the control plane accepts", () => {
  expect(parseText('{\n"format": "soaig/v1",\n"routes": [\n]\n}').syntaxProblems).toEqual([]);
  expect(parseText("routes: [\n]\n").syntaxProblems).toEqual([]);
});
