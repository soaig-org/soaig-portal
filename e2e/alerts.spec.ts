import { adminApi, expect, signIn, signInAs, test } from "./fixtures";

test("chooses who receives the problems of a workspace", async ({ page, workspace }) => {
  await signIn(page);
  await page.goto(`workspaces/${workspace}?tab=alerts`);
  await page.getByLabel("Email addresses").fill("ops@example.com");
  await page.getByLabel("Critical problems").check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("The alerts are saved.")).toBeVisible();
  expect(await adminApi("GET", `/v1/workspaces/${workspace}/alerts`)).toMatchObject({
    addresses: ["ops@example.com"],
    min_severity: "critical",
  });
});

test("creates a token that only opens the monitoring", async ({ page, viewer }) => {
  await signInAs(page, viewer);
  await page.goto("account");
  await page.getByLabel("Name of the token").fill("watcher");
  await page.getByLabel("Monitoring only").check();
  await page.getByRole("button", { name: "Create a token" }).click();
  const token = await page.getByRole("dialog").locator("code").first().innerText();
  expect(await adminApi("GET", "/v1/problems", undefined, token)).toHaveProperty("items");
  await expect(adminApi("GET", "/v1/workspaces", undefined, token)).rejects.toThrow("403");
});
