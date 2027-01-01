import AxeBuilder from "@axe-core/playwright";
import { adminApi, expect, gatewaysUpToDate, signIn, test } from "./fixtures";

const GATEWAY = process.env.SOAIG_GATEWAY_URL ?? "http://localhost:8000";
const ATTACK = "1' OR '1'='1";

test("shows an attack, then ignores a false positive", async ({ page, workspace }) => {
  await adminApi("PUT", `/v1/workspaces/${workspace}/config`, {
    format: "soaig/v1",
    workspace,
    services: [{ name: "api", host: "api.internal", port: 80 }],
    routes: [{ name: "notes", service: "api", paths: [`/${workspace}`] }],
    plugins: [
      { name: "countries", plugin: "geoip", route: "notes", config: {} },
      { name: "firewall", plugin: "waf", route: "notes", config: { mode: "block" } },
      { name: "answer", plugin: "mock", route: "notes", config: { status: 200, body: "ok" } },
    ],
  });
  await gatewaysUpToDate();
  const send = async () => {
    const response = await fetch(`${GATEWAY}/${workspace}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [{ note: ATTACK }] }),
    });
    return response.status;
  };
  expect(await send()).toBe(403);

  await signIn(page);
  await page.goto(`security?workspace=${workspace}`);
  // The page reads as often as the gateway reports.
  const route = page
    .getByRole("table", { name: "Alerts by workspace, in 24 hours" })
    .getByRole("link", { name: "notes", exact: true });
  await expect(route).toBeVisible({ timeout: 30_000 });

  const check = async (screen: string) => {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations, `${screen}, ${colorScheme}`).toEqual([]);
    }
  };
  const fitsOnPhone = async () => {
    const size = page.viewportSize();
    await page.setViewportSize({ width: 375, height: 700 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    if (size) await page.setViewportSize(size);
  };
  // The private network of the tests has no country.
  await page.getByRole("button", { name: "Unknown country" }).click();
  await expect(page.getByRole("table", { name: "Last suspicious requests" })).toContainText("notes");
  await check("security");
  await fitsOnPhone();

  await page.getByRole("button", { name: "Every country" }).click();
  await route.click();
  const requests = page.getByRole("table", { name: "Last suspicious requests" });
  await expect(requests).toContainText(`POST /${workspace}/notes`);
  await check("security of a route");
  await fitsOnPhone();

  await requests.getByRole("button", { name: /^Details/ }).click();
  await check("details of a request");
  await page.getByRole("dialog").getByRole("button", { name: "Ignore the rule 942100" }).click();
  await expect(page.getByLabel("Field")).toHaveValue("ARGS:json.items.*.note");
  await check("exception");
  await page.getByRole("button", { name: "Add the exception" }).click();
  await expect(page.getByText("The rule 942100 is ignored.")).toBeVisible();

  await gatewaysUpToDate();
  await expect.poll(send).toBe(200);
});
