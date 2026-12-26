import AxeBuilder from "@axe-core/playwright";
import { expect, signIn, test } from "./fixtures";

test("calls providers of models without a service or a route", async ({ page, workspace }) => {
  await signIn(page);
  await page.goto(`w/${workspace}/plugins/+new?plugin=llm-proxy`);
  await page.getByLabel("Name", { exact: true }).first().fill("llm");
  await page.getByRole("textbox", { name: "Paths" }).fill("/llm");
  await page.getByRole("textbox", { name: "Paths" }).press("Enter");
  await page.getByLabel("Provider", { exact: true }).selectOption("openai");
  await page.getByRole("button", { name: "Create", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Created by this plugin" })).toBeVisible();
  await expect(page.getByRole("row", { name: "openai Service https://api.openai.com/v1" })).toBeVisible();
  await expect(page.getByRole("row", { name: "llm.key-auth Plugin key-auth" })).toBeVisible();
  // No gateway has the key of this provider.
  await expect(page.getByText(`$SOAIG_SECRETS_DIR/${workspace}/openai`)).toBeVisible({ timeout: 30_000 });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
