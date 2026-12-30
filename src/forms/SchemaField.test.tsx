import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import type { JsonSchema, Problem } from "../api/types";
import { I18nProvider } from "../i18n";
import { FormContext, type Reference } from "./FormContext";
import { SchemaField } from "./SchemaField";

interface Options {
  value?: unknown;
  required?: boolean;
  problems?: Problem[];
  references?: Record<string, Reference>;
  entities?: Record<string, Reference>;
}

/** Shows a field called "Field" and gives access to its current value. */
function show(
  schema: JsonSchema,
  { value, required, problems = [], references = {}, entities }: Options = {},
) {
  const current = { value };
  const Form = () => {
    const [state, setState] = useState(value);
    current.value = state;
    return (
      <FormContext value={{ problems, references, entities }}>
        <SchemaField
          schema={schema}
          value={state}
          onChange={setState}
          path="field"
          label="Field"
          required={required}
        />
      </FormContext>
    );
  };
  render(<Form />, { wrapper: I18nProvider });
  return { user: userEvent.setup(), current };
}

describe("text", () => {
  it("removes the value when it is emptied", async () => {
    const { user, current } = show({ type: "string" }, { value: "a" });
    await user.type(screen.getByLabelText(/Field/), "b");
    expect(current.value).toBe("ab");
    await user.clear(screen.getByLabelText(/Field/));
    expect(current.value).toBeUndefined();
  });

  it("shows the default value, the help and the problems", () => {
    show(
      { type: "string", default: "/", description: "Some help." },
      { problems: [{ path: "field", message: "is wrong" }] },
    );
    const input = screen.getByPlaceholderText("/");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const notes = document.getElementById(input.getAttribute("aria-describedby") ?? "");
    expect(notes?.textContent).toBe("Some help.is wrong");
  });

  it("shows as code what the help writes between backticks", () => {
    show({ type: "string", description: "`none` for the token alone, `Bearer` by default." });
    expect([...document.querySelectorAll(".hint code")].map((code) => code.textContent)).toEqual([
      "none",
      "Bearer",
    ]);
    expect(document.querySelector(".hint")?.textContent).toBe("none for the token alone, Bearer by default.");
  });

  it("accepts several lines for a certificate", async () => {
    const { user, current } = show({ type: "string", pattern: "^-----BEGIN" });
    await user.type(screen.getByLabelText(/Field/), "a{Enter}b");
    expect(current.value).toBe("a\nb");
  });
});

it("edits a number", async () => {
  const { user, current } = show({ type: "number", minimum: 0, maximum: 1 });
  await user.type(screen.getByRole("spinbutton"), "0.5");
  expect(current.value).toBe(0.5);
  await user.clear(screen.getByRole("spinbutton"));
  expect(current.value).toBeUndefined();
});

describe("expiry", () => {
  const EXPIRY: JsonSchema = { type: "string", format: "date-time" };
  const choice = (name: string) => screen.getByRole("radio", { name }) as HTMLInputElement;

  it("lasts forever, or a few months", async () => {
    const { user, current } = show(EXPIRY);
    expect(choice("Never").checked).toBe(true);
    await user.click(choice("3 months"));
    expect(screen.getByText(/^Until /)).toBeTruthy();
    const days = (Date.parse(current.value as string) - Date.now()) / 86_400_000;
    expect(Math.round(days)).toBeGreaterThanOrEqual(89);
    expect(Math.round(days)).toBeLessThanOrEqual(92);
    await user.click(choice("Never"));
    expect(current.value).toBeUndefined();
  });

  it("proposes a date to change", async () => {
    const { user, current } = show(EXPIRY);
    expect(screen.queryByLabelText("Expiry date")).toBeNull();
    await user.click(choice("Custom"));
    expect(current.value).toBeTruthy();
    expect(screen.getByLabelText("Expiry date")).toBeTruthy();
  });

  it("edits a date in the time zone of the browser", () => {
    const { current } = show(EXPIRY, { value: "2027-01-01T00:00:00Z" });
    expect(choice("Custom").checked).toBe(true);
    const input = screen.getByLabelText("Expiry date") as HTMLInputElement;
    expect(new Date(input.value).toISOString()).toBe("2027-01-01T00:00:00.000Z");
    fireEvent.change(input, { target: { value: "2027-06-01T10:00" } });
    expect(current.value).toBe(new Date("2027-06-01T10:00").toISOString());
    // An empty date is an error to correct, not a key that lasts forever.
    fireEvent.change(input, { target: { value: "" } });
    expect(choice("Custom").checked).toBe(true);
    expect(input.validity.valid).toBe(false);
  });

  it("does not offer to last forever when an end is required", () => {
    show(EXPIRY, { value: "2027-01-01T00:00:00Z", required: true });
    expect(screen.queryByRole("radio", { name: "Never" })).toBeNull();
  });
});

describe("choice", () => {
  it("selects a value, or none", async () => {
    const { user, current } = show({ enum: ["a", "b"] });
    await user.selectOptions(screen.getByRole("combobox"), "b");
    expect(current.value).toBe("b");
    await user.selectOptions(screen.getByRole("combobox"), "None");
    expect(current.value).toBeUndefined();
  });

  it("proposes the objects to refer to, and keeps a value that is gone", () => {
    show(
      { type: "string" },
      { value: "old", required: true, references: { field: { options: ["orders"] } } },
    );
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Choose…",
      "old",
      "orders",
    ]);
  });

  it("keeps the fields of each row together when rows move or go", async () => {
    const { user, current } = show(
      {
        type: "array",
        items: {
          type: "object",
          properties: {
            provider: { type: "string" },
            models: { type: "object", additionalProperties: { type: "string" } },
          },
        },
      },
      {
        value: [
          { provider: "a", models: { fast: "a-1" } },
          { provider: "b", models: { fast: "b-1" } },
        ],
      },
    );
    const values = () => screen.getAllByLabelText<HTMLInputElement>("Value").map((input) => input.value);
    expect(screen.queryByRole("button", { name: "Move row 1 up" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Move row 2 up" }));
    expect(current.value).toEqual([
      { provider: "b", models: { fast: "b-1" } },
      { provider: "a", models: { fast: "a-1" } },
    ]);
    expect(values()).toEqual(["b-1", "a-1"]);
    // The button is gone, not the focus.
    expect((document.activeElement as HTMLInputElement).tagName).toBe("SUMMARY");
    // The first button removes the pair, the second one the row.
    await user.click(screen.getAllByRole("button", { name: "Remove row 1" })[1] as HTMLElement);
    expect(values()).toEqual(["a-1"]);
    await user.click(screen.getAllByRole("button", { name: "Add" }).at(-1) as HTMLElement);
    expect(values()).toEqual(["a-1", ""]);
  });

  it("proposes the services when a setting of a plugin names one", async () => {
    const { user, current } = show(
      {
        type: "array",
        items: { type: "object", properties: { service: { type: "string", "x-soaig-entity": "service" } } },
      },
      { value: [{}], entities: { service: { options: ["orders"] } } },
    );
    await user.selectOptions(screen.getByRole("combobox"), "orders");
    expect(current.value).toEqual([{ service: "orders" }]);
  });

  it("switches a boolean from its default value", async () => {
    const { user, current } = show({ type: "boolean", default: true });
    await user.click(screen.getByRole("checkbox", { checked: true }));
    expect(current.value).toBe(false);
  });

  it("checks several values", async () => {
    const { user, current } = show({
      type: "array",
      items: { enum: ["a", "b"] },
      minItems: 1,
      default: ["a"],
    });
    await user.click(screen.getByLabelText("b"));
    expect(current.value).toEqual(["a", "b"]);
    await user.click(screen.getByLabelText("a"));
    await user.click(screen.getByLabelText("b"));
    expect(current.value).toBeUndefined();
  });

  it("keeps an empty choice, which is not the default value", async () => {
    const { user, current } = show({
      type: "array",
      items: { enum: ["request_body"] },
      default: ["request_body"],
    });
    await user.click(screen.getByLabelText("Request body"));
    expect(current.value).toEqual([]);
    expect(screen.getByRole("checkbox", { checked: false })).toBeTruthy();
  });
});

describe("HTTP methods", () => {
  const schema: JsonSchema = { type: "array", minItems: 1, items: { type: "string", format: "http-method" } };
  const method = (name: string) => screen.getByRole<HTMLInputElement>("checkbox", { name });

  it("checks the usual ones, and holds nothing when none is checked", async () => {
    const { user, current } = show(schema);
    await user.click(method("POST"));
    await user.click(method("GET"));
    expect(current.value).toEqual(["GET", "POST"]);
    await user.click(method("GET"));
    await user.click(method("POST"));
    expect(current.value).toBeUndefined();
  });

  it("keeps a method that is not offered, even once unchecked", async () => {
    const { user, current } = show(schema, { value: ["PROPFIND", "GET"] });
    await user.click(method("POST"));
    expect(current.value).toEqual(["GET", "POST", "PROPFIND"]);
    await user.click(method("PROPFIND"));
    expect(current.value).toEqual(["GET", "POST"]);
    await user.click(method("PROPFIND"));
    expect(current.value).toEqual(["GET", "POST", "PROPFIND"]);
  });
});

describe("list of texts", () => {
  const schema: JsonSchema = { type: "array", items: { type: "string" } };

  it("adds with Enter, a comma, or by leaving the field", async () => {
    const { user, current } = show(schema);
    await user.type(screen.getByRole("textbox"), "a{Enter}b,a{Enter}c");
    await user.tab();
    expect(current.value).toEqual(["a", "b", "c"]);
  });

  it("waits for the release of the mouse to add, so that the button pressed does not move", async () => {
    const { user, current } = show(schema);
    await user.type(screen.getByRole("textbox"), "a");
    await user.pointer({ keys: "[MouseLeft>]", target: document.body });
    expect(document.activeElement).toBe(document.body);
    expect(current.value).toBeUndefined();
    await user.pointer("[/MouseLeft]");
    expect(current.value).toEqual(["a"]);
  });

  it("removes with the button or Backspace", async () => {
    const { user, current } = show(schema, { value: ["a", "b"] });
    await user.click(screen.getByRole("button", { name: "Remove a" }));
    expect(current.value).toEqual(["b"]);
    expect(document.activeElement).toBe(screen.getByRole("textbox"));
    await user.type(screen.getByRole("textbox"), "{Backspace}");
    expect(current.value).toBeUndefined();
  });
});

describe("list of countries", () => {
  const schema: JsonSchema = { type: "array", items: { type: "string", format: "country" } };

  it("shows names and keeps codes", async () => {
    const { user, current } = show(schema, { value: ["BE", "XX", "??"] });
    await user.type(screen.getByRole("combobox"), "fr{Enter}");
    expect(current.value).toEqual(["BE", "XX", "??", "FR"]);
    expect(screen.getByText("Belgium (BE)")).toBeTruthy();
    expect(screen.getByText("Unknown country (XX)")).toBeTruthy();
    expect(screen.getByText("??")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Remove France (FR)" }));
    expect(current.value).toEqual(["BE", "XX", "??"]);
  });

  it("proposes the countries, without unions nor former codes", () => {
    show(schema);
    const options = [...document.querySelectorAll("option")].map(({ value }) => value);
    expect(options).toEqual(expect.arrayContaining(["FR", "GB", "XK", "XX"]));
    for (const code of ["EU", "UK", "UN", "ZZ"]) expect(options).not.toContain(code);
  });
});

describe("rows", () => {
  const schema: JsonSchema = {
    type: "array",
    items: { type: "object", required: ["host"], properties: { host: { type: "string" } } },
  };

  it("adds, edits and removes objects", async () => {
    const { user, current } = show(schema);
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.type(screen.getByLabelText("Host"), "a");
    expect(current.value).toEqual([{ host: "a" }]);
    await user.click(screen.getByRole("button", { name: "Remove row 1" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Add" }));
    expect(current.value).toBeUndefined();
  });

  it("starts with one row when the list is required", () => {
    show(schema, { required: true });
    expect(screen.getByLabelText("Host")).toBeTruthy();
  });
});

describe("choices", () => {
  const field: JsonSchema = {
    type: "string",
    "x-soaig-choices": [
      { value: "PATH", label: "Path" },
      { value: "ARGS", label: "URL parameter", name: "Name of the parameter" },
    ],
  };

  it("shows plain words, and asks for a name when there may be one", async () => {
    const { user, current } = show(field, { required: true });
    const list = screen.getByRole("combobox", { name: "Field" });
    await user.selectOptions(list, "Path");
    expect(current.value).toBe("PATH");
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.selectOptions(list, "URL parameter");
    expect(current.value).toBe("ARGS");
    await user.type(screen.getByRole("textbox", { name: "Name of the parameter" }), "a:b");
    expect(current.value).toBe("ARGS:a:b");
    await user.clear(screen.getByRole("textbox"));
    expect(current.value).toBe("ARGS");
    await user.selectOptions(list, "Choose…");
    expect(current.value).toBeUndefined();
  });

  it("keeps a value that it does not know", () => {
    show(field, { value: "OTHER:x" });
    expect(screen.getByRole<HTMLSelectElement>("combobox").value).toBe("OTHER:x");
  });

  it("names the rows with the same words", () => {
    const more = Object.fromEntries(["a", "b", "c"].map((name) => [name, { type: "string" }]));
    const items = { type: "object", properties: { field, ...more } };
    show({ type: "array", items }, { value: [{ field: "PATH" }, { field: "ARGS:page" }] });
    const names = [...document.querySelectorAll("summary")].map(({ textContent }) => textContent);
    expect(names).toEqual(["Path", "URL parameter page"]);
  });
});

describe("pairs", () => {
  it("edits names and values", async () => {
    const { user, current } = show(
      { type: "object", additionalProperties: { type: "string" } },
      { value: { "X-Team": "a" } },
    );
    await user.click(screen.getByRole("button", { name: "Add" }));
    const inputs = screen.getAllByRole("textbox");
    await user.type(inputs[2] as HTMLElement, "X-Env");
    await user.type(inputs[3] as HTMLElement, "prod, eu");
    expect(current.value).toEqual({ "X-Team": "a", "X-Env": "prod, eu" });
    await user.click(screen.getByRole("button", { name: "Remove row 2" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: "Remove row 1" }));
    expect(current.value).toBeUndefined();
  });

  it("splits the values when a name accepts several", async () => {
    const { user, current } = show({
      type: "object",
      additionalProperties: { type: "array", items: { type: "string" } },
    });
    const [name, values] = screen.getAllByRole("textbox") as [HTMLElement, HTMLElement];
    await user.type(name, "X-Env");
    await user.type(values, "prod, eu, ");
    expect(current.value).toEqual({ "X-Env": ["prod", "eu"] });
  });
});

it("switches an optional group on and off", async () => {
  const { user, current } = show({ type: "object", properties: { path: { type: "string", default: "/" } } });
  expect(screen.queryByLabelText("Path")).toBeNull();
  await user.click(screen.getByLabelText("Field"));
  await user.type(screen.getByLabelText("Path"), "/health");
  expect(current.value).toEqual({ path: "/health" });
  await user.click(screen.getByLabelText("Field"));
  expect(current.value).toBeUndefined();
});

it("edits as JSON what has no control", () => {
  const { current } = show({ type: "object" }, { value: { a: 1 } });
  const input = screen.getByLabelText(/Field/) as HTMLTextAreaElement;
  fireEvent.change(input, { target: { value: "{" } });
  expect(input.validationMessage).toBe("This is not valid JSON.");
  expect(current.value).toEqual({ a: 1 });
  fireEvent.change(input, { target: { value: '{"b":2}' } });
  expect(input.validationMessage).toBe("");
  expect(current.value).toEqual({ b: 2 });
  fireEvent.change(input, { target: { value: " " } });
  expect(current.value).toBeUndefined();
});

it("shows the default JSON in the empty field", () => {
  show({ type: "object", default: { type: "object" } });
  expect(screen.getByLabelText<HTMLTextAreaElement>(/Field/).placeholder).toBe('{"type":"object"}');
});

describe("rows of many fields", () => {
  const text: JsonSchema = { type: "string" };
  const properties = { name: text, path: text, method: text, body: text };
  const schema: JsonSchema = { type: "array", items: { type: "object", required: ["path"], properties } };
  const rowOf = (title: string) => screen.getByText(title).closest("details") as HTMLDetailsElement;

  it("folds them under their name", async () => {
    const { user, current } = show(schema, { value: [{ name: "listOrders", path: "/orders" }] });
    expect(rowOf("listOrders").open).toBe(false);
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(rowOf("Row 2").open).toBe(true);
    await user.type(within(rowOf("Row 2")).getByLabelText(/Path/), "/");
    expect(current.value).toEqual([{ name: "listOrders", path: "/orders" }, { path: "/" }]);
  });

  it("unfolds the one with a missing value", () => {
    show(schema, { value: [{ name: "listOrders" }] });
    fireEvent.invalid(within(rowOf("listOrders")).getByLabelText(/Path/));
    expect(rowOf("listOrders").open).toBe(true);
  });

  it("stays as the reader left it", () => {
    show(schema, { value: [{ name: "listOrders" }] });
    const row = rowOf("listOrders");
    row.open = true;
    fireEvent(row, new Event("toggle"));
    expect(row.open).toBe(true);
  });
});

describe("two fields of which one is enough", () => {
  const list = { type: "array", items: { type: "string" } };
  const schema: JsonSchema = {
    type: "object",
    properties: { hosts: list, paths: list },
    anyOf: [{ required: ["hosts"] }, { required: ["paths"] }],
  };

  it("asks for one of them, then for none", async () => {
    const { user } = show(schema, { value: {}, required: true });
    const hosts = () => screen.getByLabelText<HTMLInputElement>(/^Hosts/);
    const paths = () => screen.getByLabelText<HTMLInputElement>(/^Paths/);
    expect(screen.getByText("required without “Paths”")).toBeTruthy();
    expect(screen.getByText("required without “Hosts”")).toBeTruthy();
    expect([hosts().required, paths().required]).toEqual([true, true]);

    await user.type(paths(), "/orders{Enter}");
    expect(screen.queryByText(/required without/)).toBeNull();
    expect([hosts().required, paths().required]).toEqual([false, false]);
  });
});

it("writes in capital letters what must be", async () => {
  const { current, user } = show({ type: "array", items: { type: "string", pattern: "^[A-Z]+$" } });
  await user.type(screen.getByLabelText(/^Field/), "get,");
  expect(current.value).toEqual(["GET"]);
});
