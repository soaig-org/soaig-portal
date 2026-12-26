import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, signIn, test } from "./fixtures";

async function checkAccess(page: Page) {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
}

test("publishes an API in one form, and sees its first call", async ({ page, workspace }) => {
  await signIn(page);
  await page.goto(`w/${workspace}/services`);
  await page.getByRole("link", { name: "Publish an API" }).click();
  // The gateway itself plays the API.
  await page.getByLabel("Address of the API").fill("http://gateway:8100/health");
  await page.getByLabel("Public path").fill(`/${workspace}`);
  await checkAccess(page);
  await page.getByRole("button", { name: "Publish" }).click();

  await expect(page.getByRole("heading", { name: "Your API is published" })).toBeVisible();
  await expect(page.getByText("Waiting for the first call…")).toBeVisible();
  await checkAccess(page);
  const command = await page.locator("code", { hasText: /^curl/ }).innerText();
  const [, key = "", address = ""] = /'X-API-Key: (.+)' '(.+)'$/.exec(command) ?? [];
  const call = async (headers = {}) => (await fetch(address, { headers })).status;
  await expect.poll(() => call(), { timeout: 15_000 }).toBe(401);
  await expect.poll(() => call({ "X-API-Key": key }), { timeout: 15_000 }).toBe(200);
  await expect(page.getByText("The first call arrived.")).toBeVisible({ timeout: 20_000 });
  await checkAccess(page);
});
