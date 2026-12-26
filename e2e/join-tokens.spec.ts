import { adminApi, expect, signIn, test } from "./fixtures";

test("gives a token to a new gateway, then revokes it", async ({ page, workspace }) => {
  await signIn(page);
  await page.getByRole("link", { name: "Add a gateway" }).click();
  await page.getByLabel("Name of the gateway").fill(workspace);
  await page.getByRole("button", { name: "Create a token" }).click();
  const dialog = page.getByRole("dialog", { name: "Start this gateway" });
  await expect(dialog.getByText(/^docker run .*SOAIG_JOIN_TOKEN=soaig_join_/s)).toBeVisible();
  await dialog.getByRole("button", { name: "I have copied it" }).click();

  await page.getByRole("button", { name: `Revoke ${workspace}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByRole("button", { name: `Revoke ${workspace}` })).toHaveCount(0);
});

test("gives a token to a cluster", async ({ page, cluster }) => {
  await signIn(page);
  await page.goto("gateways/+new");
  await page.getByLabel("The gateways of a cluster").check();
  await page.getByLabel("Cluster", { exact: true }).selectOption(cluster);
  await page.getByLabel("Name of the token").fill(cluster);
  await page.getByRole("button", { name: "Create a token" }).click();
  await page.getByRole("button", { name: "I have copied it" }).click();
  await expect(page.getByRole("row", { name: new RegExp(`^${cluster} ${cluster}`) })).toBeVisible();
  await adminApi("DELETE", `/v1/join-tokens/${cluster}`);
});

test("keeps a gateway that is connected", async ({ page }) => {
  await signIn(page);
  await page.goto("gateways/+new");
  await page.getByLabel("Name of the gateway").fill("gateway-1");
  await page.getByRole("button", { name: "Create a token" }).click();
  await expect(page.getByRole("alert")).toContainText("A gateway with this name is connected.");
});
