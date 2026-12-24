import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { KIND_DESCRIPTIONS } from "../objects/kinds";
import { createI18n } from ".";
import { fr } from "./fr";
import { EXPLANATIONS } from "./messages";

const french = createI18n("fr", () => {});
const english = createI18n("en", () => {});

/** The texts written in the code as t("…"). */
function textsOfTheCode(): string[] {
  const root = join(import.meta.dirname, "..");
  const files = readdirSync(root, { recursive: true, encoding: "utf8" });
  return files
    .filter((file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"))
    .flatMap((file) => [...readFileSync(join(root, file), "utf8").matchAll(/\bt\(\s*"([^"]+)"/g)])
    .map((match) => match[1] ?? "");
}

function textsOfTheKinds(): string[] {
  return Object.values(KIND_DESCRIPTIONS).flatMap(({ title, create, summary, deletion, columns }) => [
    title,
    create,
    summary,
    deletion,
    ...columns.map((column) => column.title),
  ]);
}

describe("French", () => {
  it("covers every text of the interface", () => {
    const texts = [...textsOfTheCode(), ...textsOfTheKinds(), ...EXPLANATIONS];
    expect(texts.length).toBeGreaterThan(100);
    expect(texts.filter((text) => !(text in fr))).toEqual([]);
  });

  it("keeps the parameters", () => {
    const parameters = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [source, translation] of Object.entries(fr)) {
      expect(parameters(translation), source).toEqual(parameters(source));
    }
  });
});

describe("createI18n", () => {
  it("fills in the parameters", () => {
    expect(french.t("Delete {name}?", { name: "orders" })).toBe("Supprimer orders ?");
    expect(english.t("Hello {name}")).toBe("Hello {name}");
  });

  it("keeps an unknown text as it is", () => {
    expect(french.t("Text of another plugin")).toBe("Text of another plugin");
  });

  it.each([
    ["'My API' does not match pattern '^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$'", /^A name has letters/],
    ["is not a valid name", /^A name has letters/],
    [
      "'http://a:80' does not match pattern '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\\\\.)*[a-z0-9]([a-z0-9-]*[a-z0-9])?$|^[0-9a-f:.]+$'",
      /^http:\/\/a:80 is not a host name\./,
    ],
    ["'x' does not match pattern '^https?://[^/\\\\s]+(/\\\\S*)?$'", /^x is not a web address/],
    ["'orders' does not match pattern '^/([A-Za-z0-9])*$'", /^orders is not a path/],
    ["'get' does not match pattern '^[A-Z]+$'", /^Write get in capital letters/],
    ["'a b' does not match pattern '^[0-9a-f]{64}$'", /^a b does not have the expected format/],
    ["'eur' does not match pattern '^[A-Z]{3}$'", /^Write eur in capital letters/],
    ['the workspace "shop" may not use the plugin waf', /^The workspace shop may not use the plugin waf\.$/],
    ["must have between 12 and 200 characters", /^Between 12 and 200 characters/],
    ["minProperties: got 0, want 1", /^Fill in at least one/],
    ["maximum: got 70,000, want 65,535", /^The maximum is 65,535\.$/],
    [
      "'{ a: .b' is not valid jq: line 1, column 8: expected closing brace, found the end",
      /^The filter has a mistake at line 1, column 8\.$/,
    ],
    ["expected closing brace, found the end", /^A closing brace is missing/],
    ["expected term, found the end", /^The filter is not complete\.$/],
    ['expected term, found "}"', /^} is not expected here\.$/],
    ["unknown filter sum", /^The function sum does not exist\.$/],
    ["unknown variable $x", /^The variable \$x does not exist\.$/],
    ['cannot index 3 with "bar"', /^"bar" cannot be read in 3\.$/],
    ["key must be a string at line 1 column 2", /^line 1, column 2$/],
    ['The workspace "shop" does not exist.', /^The workspace shop does not exist\.$/],
  ])("explains %s", (message, expected) => {
    expect(english.explain(message)).toMatch(expected);
  });

  it("translates what it explains, and keeps the messages that it does not know", () => {
    expect(french.explain('service "orders" does not exist')).toBe("L’objet service orders n’existe pas.");
    expect(french.explain("is odd")).toBe("is odd");
  });

  it("formats numbers for the language", () => {
    expect(english.number(1234.5)).toBe("1,234.5");
    expect(french.number(1234.5)).toMatch(/^1\s234,5$/);
  });

  it.each([
    [0, "now"],
    [42, "42 seconds ago"],
    [60, "1 minute ago"],
    [7_300, "2 hours ago"],
    [86_400, "yesterday"],
    [-30, "now"],
  ])("tells the time since %d seconds", (seconds, expected) => {
    vi.useFakeTimers({ now: new Date("2026-12-21T12:00:00Z") });
    expect(english.ago(new Date(Date.now() - seconds * 1000).toISOString())).toBe(expected);
  });

  it.each([
    [42, "42 sec"],
    [750, "12 min"],
    [7_300, "2 hr"],
    [3 * 86_400, "3 days"],
  ])("tells how long %d seconds are", (seconds, expected) => {
    vi.useFakeTimers({ now: new Date("2026-12-21T12:00:00Z") });
    expect(english.elapsed(new Date(Date.now() - seconds * 1000).toISOString())).toBe(expected);
  });
});
