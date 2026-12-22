import { adminApi, expect, signIn, signInAs, test } from "./fixtures";

test("gives someone a role, and follows what they change", async ({ page, workspace, viewer }) => {
  const newService = page.getByRole("link", { name: "New service" });

  await test.step("a viewer only reads", async () => {
    await signInAs(page, viewer);
    await page.goto(`w/${workspace}/services`);
    await expect(page.getByText("Nothing here yet")).toBeVisible();
    await expect(newService).toHaveCount(0);
  });

  await test.step("the administrator makes them an editor", async () => {
    await page.getByRole("button", { name: "Sign out" }).click();
    await signIn(page);
    await page.goto(`users/${viewer.name}`);
    await page.getByRole("main").getByLabel(workspace).selectOption("Editor");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(`${viewer.name} is saved.`)).toBeVisible();
  });

  await test.step("the editor creates a service, with a token too", async () => {
    await signInAs(page, viewer);
    await page.goto(`w/${workspace}/services`);
    await newService.click();
    await page.getByLabel("Name", { exact: true }).fill("orders");
    await page.getByLabel("Host", { exact: true }).fill("orders.internal");
    await page.getByRole("button", { name: "Create", exact: true }).click();
    await expect(page.getByRole("heading", { name: "orders" })).toBeVisible();

    await page.goto("account");
    await page.getByLabel("Name of the token").fill("script");
    await page.getByRole("button", { name: "Create a token" }).click();
    const token = await page.getByRole("dialog").locator("code").innerText();
    const me = await adminApi("GET", "/v1/me", undefined, token);
    expect(me.name).toBe(viewer.name);
  });

  await test.step("the history of the service names them", async () => {
    await page.goto(`w/${workspace}/services/orders`);
    await page.getByRole("link", { name: "History" }).click();
    await page.getByRole("button", { name: "Details of service/orders" }).click();
    await expect(page.getByRole("dialog")).toContainText(viewer.name);
    await expect(page.getByRole("dialog")).toContainText("orders.internal");
  });
});
