import { expect, it } from "vitest";
import { colorLines } from "./yamlColors";

const colored = (yaml: string) =>
  colorLines(yaml).map((line) => line.flatMap(({ text, color }) => (color ? [`${color} ${text}`] : [])));

it("colors keys, values and comments", () => {
  const yaml = `# Shop
routes:
  - name: orders # first
    "strip path" : true
    port: 80
    note: 'a: b # c'
    paths: [/a, /b]
    old: &x !!str 1
    new: *x`;
  expect(colored(yaml)).toEqual([
    ["comment # Shop"],
    ["key routes"],
    ["key name", "string orders", "comment # first"],
    ['key "strip path"', "constant true"],
    ["key port", "constant 80"],
    ["key note", "string 'a: b # c'"],
    ["key paths", "string /a", "string /b"],
    ["key old", "constant &x", "constant !!str", "constant 1"],
    ["key new", "constant *x"],
  ]);
});

it("colors each line of a long text", () => {
  expect(colored("spec: |\n  a: 1\n\n  # b\nnext: 2")).toEqual([
    ["key spec"],
    ["string   a: 1"],
    [],
    ["string   # b"],
    ["key next", "constant 2"],
  ]);
});

it.each(["", "\n", "a: [1, {b: ", 'a: "open\n  b', "\ta: 1\n", "a: 1\n---\nb: 2\n...\n", "a:\n - b\n- ]"])(
  "never changes the text: %j",
  (yaml) => {
    const text = colorLines(yaml).map((line) => line.map((part) => part.text).join(""));
    expect(text.join("\n")).toBe(yaml);
  },
);
