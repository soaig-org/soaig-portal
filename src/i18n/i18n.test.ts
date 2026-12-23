import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { KIND_DESCRIPTIONS } from "../objects/kinds";
import { createI18n } from ".";
import { fr } from "./fr";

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
    const texts = [...textsOfTheCode(), ...textsOfTheKinds()];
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
