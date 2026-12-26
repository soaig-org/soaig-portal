import AxeBuilder from "@axe-core/playwright";
import { adminApi, expect, gatewaysUpToDate, signIn, test } from "./fixtures";

const GATEWAY = process.env.SOAIG_GATEWAY_URL ?? "http://localhost:8000";

test("refuses the clients without a key, until somebody stops it", async ({ page, workspace }) => {
  await adminApi("PUT", `/v1/workspaces/${workspace}/config`, {
    format: "soaig/v1",
    workspace,
    services: [{ name: "api", host: "api.internal", port: 80 }],
    routes: [{ name: "notes", service: "api", paths: [`/${workspace}`] }],
    consumers: [{ name: "app" }],
    plugins: [{ name: "answer", plugin: "mock", route: "notes", config: { status: 200, body: "ok" } }],
  });
  const { key } = await adminApi("POST", `/v1/workspaces/${workspace}/keys`, {
    name: "app",
    consumer: "app",
  });
  await gatewaysUpToDate();
  const statusFor = async (headers: Record<string, string> = {}) =>
    (await fetch(`${GATEWAY}/${workspace}/notes`, { headers })).status;

  await signIn(page);
  await page.goto(`security?workspace=${workspace}`);
  await page.getByRole("button", { name: "Under attack…" }).click();
  await page.getByLabel("Clients without a key").selectOption("Refuse them all");
  const { violations: inWindow } = await new AxeBuilder({ page }).analyze();
  expect(inWindow).toEqual([]);
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByRole("alert")).toContainText(`is on in ${workspace}`);

  await expect.poll(() => statusFor()).toBe(503);
  expect(await statusFor({ "X-API-Key": key })).toBe(200);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations, colorScheme).toEqual([]);
  }
  await page.setViewportSize({ width: 375, height: 700 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect.poll(() => statusFor()).toBe(200);
});
