import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { highlight } from "./highlight";

function colored(code: string) {
  const { container } = render(<pre>{highlight(code)}</pre>);
  expect(container.textContent).toBe(code);
  return [...container.querySelectorAll("span")].map((part) => [part.className, part.textContent]);
}

test("colors the values of a YAML document, not its keys", () => {
  const yaml =
    'routes:\n  - name: orders\n    paths:\n      - /orders\n    port: 80\n    note: "a: b"\n    on: true\n';
  expect(colored(yaml)).toEqual([
    ["string", "orders"],
    ["string", "/orders"],
    ["constant", "80"],
    ["string", '"a: b"'],
    ["constant", "true"],
  ]);
});

test("colors the values of a JSON body, not its keys", () => {
  expect(colored('{\n  "name": "orders",\n  "port": 80\n}')).toEqual([
    ["string", '"orders"'],
    ["constant", "80"],
  ]);
});
