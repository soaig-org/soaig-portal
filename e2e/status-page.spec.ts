import { adminApi, expect, signIn, test } from "./fixtures";

test("publishes a status page, then closes it", async ({ page, workspace }) => {
  await adminApi("POST", `/v1/workspaces/${workspace}/services`, { name: "orders", host: "gateway" });
  await signIn(page);
  await page.goto(`workspaces/${workspace}?tab=status-page`);
  await page.getByLabel("Title of the page").fill("Shop");
  await page.getByRole("checkbox", { name: "orders" }).check();
  await page.getByLabel("Public name of orders").fill("Your orders");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("link", { name: /\/status\// })).toBeVisible();
  expect(await adminApi("GET", `/v1/workspaces/${workspace}/status-page`)).toMatchObject({
    title: "Shop",
    services: [{ service: "orders", name: "Your orders" }],
  });

  await page.getByRole("button", { name: "Delete the page" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("button", { name: "Publish" })).toBeVisible();
});
