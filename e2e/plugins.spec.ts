import type { JsonSchema, PluginManifest } from "../src/api/types";
import { widgetOf } from "../src/forms/schema";
import { PLUGIN_DRAWINGS } from "../src/ui/pluginDrawings";
import { adminApi, expect, signIn, test } from "./fixtures";

/** Settings that can only be written as JSON, while their schema does not ask for it. */
function withoutControl(schema: JsonSchema): string[] {
  if (schema.additionalProperties === true) return [];
  return Object.entries(schema.properties ?? {}).flatMap(([name, property]) => [
    ...(widgetOf(property) === "json" && property.additionalProperties !== true ? [name] : []),
    ...withoutControl(property),
    ...withoutControl(property.items ?? {}),
  ]);
}

test("every official plugin has its logo and its form", async ({ page, workspace }) => {
  const { items }: { items: PluginManifest[] } = await adminApi("GET", "/v1/plugins");
  await signIn(page);
  for (const { name, schema } of items) {
    await test.step(name, async () => {
      expect(PLUGIN_DRAWINGS.has(name), "logo").toBe(true);
      expect(withoutControl(schema), "settings without control").toEqual([]);
      await page.goto(`w/${workspace}/plugins/+new?plugin=${name}`);
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
      // The settings may have a name too, after the one of the plugin.
      await expect(page.getByLabel("Name", { exact: true }).first()).toHaveValue(name);
    });
  }
});
