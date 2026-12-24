import AxeBuilder from "@axe-core/playwright";
import { adminApi, expect, gatewaysUpToDate, signIn, test } from "./fixtures";

/** The version of the plugin that the gateway runs. */
async function runningVersion() {
  const { items } = await adminApi("GET", "/v1/data-planes");
  return items[0].status.plugins.mock;
}

// Written by tools/marketplace.sh. A failure must not leave the plugin to the next tests.
test.afterEach(async () => {
  const { items } = await adminApi("GET", "/v1/installed-plugins");
  for (const { name } of items) await adminApi("DELETE", `/v1/installed-plugins/${name}`);
});

test("a plugin is installed on the gateway, then uninstalled", async ({ page }) => {
  await gatewaysUpToDate();
  const bundled = await runningVersion();
  await signIn(page);
  await page.getByRole("link", { name: "Marketplace" }).click();
  await expect(page.getByText(`In the image of the gateways: ${bundled}`)).toBeVisible();

  await page.getByRole("button", { name: "Install mock" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("This plugin comes from a third party.")).toBeVisible();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  }
  await dialog.getByRole("button", { name: "Install" }).click();
  await expect(page.getByText("mock 9.0.0 is installed.")).toBeVisible();
  await expect.poll(runningVersion, { timeout: 30_000 }).toBe("9.0.0");

  await page.getByRole("button", { name: "Uninstall mock" }).click();
  await dialog.getByRole("button", { name: "Uninstall" }).click();
  await expect(page.getByText("mock is uninstalled.")).toBeVisible();
  await expect.poll(runningVersion, { timeout: 30_000 }).toBe(bundled);
});
