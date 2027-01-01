import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { adminApi, expect, gatewaysUpToDate, signIn, test } from "./fixtures";

/** The version of the plugin that the gateway runs. */
async function runningVersion(plugin = "mock") {
  const { items } = await adminApi("GET", "/v1/data-planes");
  return items[0].status.plugins[plugin];
}

async function expectAccessible(page: Page) {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  }
}

/** The archive of a plugin that says hello. */
function packGreeter(version: string): Buffer {
  const folder = mkdtempSync(join(tmpdir(), "greeter-"));
  const write = (file: string, content: string) => writeFileSync(join(folder, "greeter", file), content);
  mkdirSync(join(folder, "greeter"));
  write(
    "plugin.yaml",
    `name: greeter\nversion: ${version}\nsummary: Says hello.\npriority: 1\nphases: [access]\nscopes: [route]\nsoaig: ">=0.6.0"\n`,
  );
  write("schema.json", '{"type": "object", "additionalProperties": false}');
  write(
    "handler.lua",
    `return { name = "greeter", version = "${version}", priority = 1, access = function() end }`,
  );
  const archive = execFileSync("tar", ["-czf", "-", "-C", folder, "greeter"]);
  rmSync(folder, { recursive: true });
  return archive;
}

// A failure must not leave the plugins of these tests to the next ones, which need the others.
test.afterEach(async () => {
  const { items } = await adminApi("GET", "/v1/installed-plugins");
  const added = items.filter(({ name }: { name: string }) => ["mock", "greeter"].includes(name));
  for (const { name } of added) await adminApi("DELETE", `/v1/installed-plugins/${name}`);
});

test("each official plugin has a link to its source code", async ({ page }) => {
  await signIn(page);
  await page.goto("marketplace");
  const source = (name: string) => page.getByRole("link", { name: `Source code of ${name}`, exact: true });
  await expect(source("waf")).toHaveAttribute("href", /soaig-marketplace\/tree\/[0-9a-f]{40}\/plugins\/waf$/);
  await expect(source("cors")).toHaveAttribute("href", /soaig-core\/tree\/main\/plugins\/cors$/);
});

test("the plugins of one category are kept, on a phone too", async ({ page }) => {
  await signIn(page);
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto("marketplace");
  const filter = page.getByRole("group", { name: "Category" });
  await filter.getByRole("button", { name: /^AI/ }).click();
  await expect(page.getByRole("rowheader", { name: /^llm-proxy/ })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: /^waf/ })).toBeHidden();
  await expectAccessible(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("a plugin is installed on the gateway, then uninstalled", async ({ page }) => {
  await gatewaysUpToDate();
  const bundled = await runningVersion();
  await signIn(page);
  await page.getByRole("link", { name: "Marketplace" }).click();
  const row = page.getByRole("row", { name: /^mock/ });
  await expect(row.getByText("In the image of the gateways")).toBeVisible();
  await expect(row).toContainText(`${bundled}`);

  await page.getByRole("button", { name: "Change version of mock" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("This plugin comes from a third party.")).toBeVisible();
  await expectAccessible(page);
  await dialog.getByRole("button", { name: "Change version" }).click();
  await expect(page.getByText("mock 9.0.0 is installed.")).toBeVisible();
  await expect.poll(runningVersion, { timeout: 30_000 }).toBe("9.0.0");

  await page.getByRole("button", { name: "Uninstall mock" }).click();
  await dialog.getByRole("button", { name: "Uninstall" }).click();
  await expect(page.getByText("mock is uninstalled.")).toBeVisible();
  await expect.poll(runningVersion, { timeout: 30_000 }).toBe(bundled);
});

test("a plugin is sent as a file, marked everywhere, then replaced", async ({ page, workspace }) => {
  await signIn(page);
  await page.getByRole("link", { name: "Marketplace" }).click();
  const dialog = page.getByRole("dialog");
  const send = async (version: string) => {
    const file = { name: "greeter.tar.gz", mimeType: "application/gzip", buffer: packGreeter(version) };
    await dialog.getByLabel("Package of the plugin").setInputFiles(file);
    await expect(dialog.getByText(`This file holds greeter ${version}.`)).toBeVisible();
    await dialog.getByLabel("I have read this code").check();
  };

  await page.getByRole("button", { name: "Send a plugin" }).click();
  await send("0.1.0");
  await dialog.getByLabel(workspace).check();
  await expect(dialog.getByText(/^These gateways accept it: /)).toBeVisible();
  await expectAccessible(page);
  await dialog.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("greeter 0.1.0 is sent.")).toBeVisible();
  await expect(page.getByText(`Only for ${workspace}`)).toBeVisible();
  await expectAccessible(page);
  // The gateway only receives it for a route that uses it.
  expect(await runningVersion("greeter")).toBeUndefined();

  await adminApi("POST", `/v1/workspaces/${workspace}/services`, {
    name: "api",
    host: "localhost",
    port: 80,
  });
  await adminApi("POST", `/v1/workspaces/${workspace}/routes`, {
    name: "api",
    service: "api",
    paths: [`/${workspace}`],
  });
  await page.goto(`w/${workspace}/plugins/+new`);
  await expectAccessible(page);
  await page.getByRole("button", { name: /^Not certified greeter/ }).click();
  await expect(page.getByRole("img", { name: "Not certified" })).toBeVisible();
  await adminApi("POST", `/v1/workspaces/${workspace}/plugins`, {
    name: "hello",
    plugin: "greeter",
    route: "api",
  });
  await expect.poll(() => runningVersion("greeter"), { timeout: 30_000 }).toBe("0.1.0");

  await page.goto("marketplace");
  await page.getByRole("button", { name: "Replace greeter" }).click();
  await send("0.2.0");
  await dialog.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("greeter 0.2.0 is sent.")).toBeVisible();
  await expect.poll(() => runningVersion("greeter"), { timeout: 30_000 }).toBe("0.2.0");
  await adminApi("DELETE", `/v1/workspaces/${workspace}/plugins/hello`);
});
