import type { JsonSchema, PluginManifest } from "../src/api/types";
import { widgetOf } from "../src/forms/schema";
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
  for (const { name, logo, schema } of items) {
    await test.step(name, async () => {
      expect(logo, "logo").toContain("<svg");
      expect(withoutControl(schema), "settings without control").toEqual([]);
      await page.goto(`w/${workspace}/plugins/+new?plugin=${name}`);
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
      // The policy of the portal lets the browser draw it.
      const image = page.locator(".page-header img.plugin-logo");
      await expect
        .poll(() => image.evaluate((logo: HTMLImageElement) => logo.naturalWidth))
        .toBeGreaterThan(0);
      // The settings may have a name too, after the one of the plugin.
      await expect(page.getByLabel("Name", { exact: true }).first()).toHaveValue(name);
    });
  }
});

test("a large number of tokens fits in its field", async ({ page, workspace }) => {
  await signIn(page);
  await page.goto(`w/${workspace}/plugins/+new?plugin=token-budget`);
  const tokens = page.getByLabel("Tokens", { exact: true });
  await tokens.fill("1000000000000");
  expect(await tokens.evaluate((input) => input.scrollWidth - input.clientWidth)).toBeLessThanOrEqual(0);
});

test("a filter of jq is tried on an example, then runs in the gateway", async ({ page, workspace }) => {
  const objects = {
    format: "soaig/v1",
    workspace,
    // The gateway itself plays the API.
    services: [{ name: "health", host: "gateway", port: 8100 }],
    routes: [{ name: "health", service: "health", paths: [`/${workspace}`] }],
  };
  await adminApi("PUT", `/v1/workspaces/${workspace}/config`, objects);
  await signIn(page);
  await page.goto(`w/${workspace}/plugins/+new?plugin=data-mapper&route=health`);
  await page.getByRole("checkbox", { name: "Response" }).check();
  const response = page.getByRole("group", { name: "Response" });
  await response.getByLabel("Filter", { exact: true }).fill("{ state: .status | }");
  await expect(response.getByRole("status")).toContainText("Line 1, column 20");
  await response.getByLabel("Filter", { exact: true }).fill("{ state: .status }");
  await expect(response.getByRole("status")).toHaveText("The filter is valid.");
  await response.getByLabel(/Example/).fill('{ "status": "ok", "version": 3 }');
  await expect(response.getByLabel("Result")).toHaveValue('{\n  "state": "ok"\n}');
  await page.getByRole("button", { name: "Create" }).click();
  const read = async () => (await fetch(`http://localhost:8000/${workspace}/health`)).text();
  await expect.poll(read, { timeout: 15_000 }).toMatch(/^\{"state":"[a-z]+"\}$/);
});
