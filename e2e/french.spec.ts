import { type JsonSchema, KINDS, type PluginManifest, type Settings } from "../src/api/types";
import { choiceOf, labelOf } from "../src/forms/schema";
import { fr } from "../src/i18n/fr";
import { adminApi, expect, test } from "./fixtures";

/** Fields that no form shows. */
const HIDDEN = ["plugin", "sha256"];

function textsOf(schema: JsonSchema): string[] {
  // Written as JSON, without any field.
  if (schema.additionalProperties === true) return [];
  return Object.entries(schema.properties ?? {}).flatMap(([name, property]) => {
    if (HIDDEN.includes(name)) return [];
    const { description = labelOf(name), items = {} } = property;
    // The other choices are names, such as "ES256".
    const choices = (items.enum ?? [])
      .map(String)
      .filter((option) => option.includes("_"))
      .map(choiceOf);
    const words = (property["x-soaig-choices"] ?? []).flatMap(({ label, name = label }) => [label, name]);
    return [labelOf(name), description, ...choices, ...words, ...textsOf(property), ...textsOf(items)];
  });
}

test("the schemas of the control plane are translated", async () => {
  const schemas: JsonSchema[] = await Promise.all(
    KINDS.map((kind) => adminApi("GET", `/schemas/${kind.slice(0, -1)}.json`)),
  );
  const { items: plugins }: { items: PluginManifest[] } = await adminApi("GET", "/v1/plugins");
  const { control_plane, gateways }: Settings = await adminApi("GET", "/v1/settings");
  const settings = [control_plane, ...gateways.map(({ settings }) => settings ?? [])].flat();
  const texts = [
    ...settings.map(({ name, description = name }) => description),
    ...[...schemas, ...plugins.map(({ schema }) => schema)].flatMap(textsOf),
    ...plugins.flatMap(({ summary = "", description = "", category = "" }) => [
      summary,
      description,
      category,
    ]),
  ];
  // The settings of a plugin replace this description.
  const missing = new Set(
    texts.filter((text) => !(text in fr) && text !== "Checked against the schema of the plugin."),
  );
  expect([...missing]).toEqual([]);
});
