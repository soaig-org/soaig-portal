import { expect, signIn, test } from "./fixtures";

const GATEWAY = "http://localhost:8000";

test("publishes an API, protects it with a key, and calls it", async ({ page, workspace }) => {
  const path = `/${workspace}`;
  const status = async (key = "") => (await fetch(GATEWAY + path, { headers: { "X-API-Key": key } })).status;
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const field = (name: string) => page.getByLabel(name, { exact: true });
  await signIn(page);

  await test.step("service", async () => {
    await page.getByLabel("Workspace", { exact: true }).selectOption(workspace);
    await page.getByRole("link", { name: "New service" }).click();
    await field("Name").fill("health");
    // The gateway itself plays the API.
    await field("Host").fill("gateway");
    await field("Port optional").fill("8100");
    await field("Path").fill("/health");
    await button("Create").click();
    await expect(page.getByRole("heading", { name: "health" })).toBeVisible();
  });

  await test.step("route, from the page of its service", async () => {
    await page.getByRole("link", { name: "New route" }).click();
    await field("Name").fill("health");
    await expect(field("Service")).toHaveValue("health");
    await field("Paths optional").fill(path);
    await button("Create").click();
    await expect(page.getByRole("status").filter({ hasText: "Gateways synchronized: 1/1" })).toBeVisible();
    await expect.poll(() => status(), { timeout: 15_000 }).toBe(200);
  });

  await test.step("plugin, from the page of its route", async () => {
    await page.getByRole("link", { name: "New plugin" }).click();
    await page.getByRole("button", { name: /^key-auth/ }).click();
    await expect(field("Name")).toHaveValue("health-key-auth");
    await button("Create").click();
    await expect.poll(() => status(), { timeout: 15_000 }).toBe(401);
  });

  await test.step("plugin off, then on again", async () => {
    await page.getByRole("navigation").getByRole("link", { name: "Plugins" }).click();
    const protection = page.getByRole("switch", { name: "Turn on health-key-auth" });
    await protection.click();
    await expect(protection).not.toBeChecked();
    await expect.poll(() => status(), { timeout: 15_000 }).toBe(200);
    await protection.click();
    await expect(protection).toBeChecked();
    await expect.poll(() => status(), { timeout: 15_000 }).toBe(401);
  });

  for (const kind of ["Routes", "Services"]) {
    await test.step(`${kind} off, then on again`, async () => {
      await page.getByRole("navigation").getByRole("link", { name: kind }).click();
      const health = page.getByRole("switch", { name: "Turn on health" });
      await health.click();
      await expect(health).not.toBeChecked();
      await expect.poll(() => status(), { timeout: 15_000 }).toBe(503);
      await health.click();
      await expect(health).toBeChecked();
      await expect.poll(() => status(), { timeout: 15_000 }).toBe(401);
    });
  }

  await test.step("consumer and its key", async () => {
    await page.getByRole("link", { name: "Consumers" }).click();
    await page.getByRole("link", { name: "New consumer" }).click();
    await field("Name").fill("app");
    await button("Create").click();
    await page.getByRole("link", { name: "New API key" }).click();
    await field("Name").fill("app-key");
    await button("Create").click();
    const key = await page.getByRole("dialog").locator("code").innerText();
    await button("I have copied it").click();
    await expect.poll(() => status(key), { timeout: 15_000 }).toBe(200);
  });

  await test.step("a refused change", async () => {
    await page.goto(`w/${workspace}/services/health`);
    await field("Host").fill("not a host");
    await button("Save").click();
    await expect(page.getByRole("alert")).toContainText("The configuration is not valid.");
    await expect(field("Host")).toHaveAttribute("aria-invalid", "true");
  });

  await test.step("removal of the protection, from the declarative file", async () => {
    await page.getByRole("link", { name: "Configuration", exact: true }).click();
    const file = page.getByLabel("Declarative file");
    const yaml = await file.inputValue();
    await file.fill(`${yaml.slice(0, yaml.indexOf("plugins:"))}plugins: []\n`);
    await button("Review the changes").click();
    await expect(page.getByText("plugin/health-key-auth")).toBeVisible();
    await button("Apply these changes").click();
    await expect.poll(() => status(), { timeout: 15_000 }).toBe(200);
  });
});
