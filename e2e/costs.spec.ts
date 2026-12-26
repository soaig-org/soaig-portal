import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { adminApi, expect, gatewaysUpToDate, signIn, test } from "./fixtures";

const GATEWAY = process.env.SOAIG_GATEWAY_URL ?? "http://localhost:8000";

test("shows and exports what the calls of a consumer cost, and stops them over the budget", async ({
  page,
  workspace,
}) => {
  await adminApi("PUT", `/v1/workspaces/${workspace}/config`, {
    format: "soaig/v1",
    workspace,
    // The status page of the gateway plays the service.
    services: [{ name: "status", host: "127.0.0.1", port: 8100, path: "/health" }],
    routes: [{ name: "status", service: "status", paths: [`/${workspace}`] }],
    consumers: [{ name: "ann" }],
    plugins: [
      { name: "keys", plugin: "key-auth", service: "status" },
      {
        name: "price",
        plugin: "pricing",
        service: "status",
        config: { price: 0.25, budget: 1.5, over_budget: "block" },
      },
    ],
  });
  const { key } = await adminApi("POST", `/v1/workspaces/${workspace}/keys`, {
    name: "ann",
    consumer: "ann",
  });
  await gatewaysUpToDate();
  for (let i = 0; i < 6; i++) {
    const response = await fetch(`${GATEWAY}/${workspace}`, { headers: { "X-API-Key": key } });
    expect(response.status).toBe(200);
  }
  const refused = await fetch(`${GATEWAY}/${workspace}`, { headers: { "X-API-Key": key } });
  expect(refused.status).toBe(429);

  await signIn(page);
  await page.goto(`costs?workspace=${workspace}`);
  // The gateway reports every 10 seconds, and the page reads as often.
  const row = page.getByRole("row", { name: /^ann/ });
  await expect(row).toContainText("€1.50", { timeout: 30_000 });
  await expect(
    page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Costs" }),
  ).toBeVisible();
  await row.getByRole("button", { name: "ann" }).click();
  await expect(page.getByRole("table", { name: "Detail of ann" })).toContainText("€0.25");
  await expect(page.getByRole("row", { name: /^price/ })).toContainText("Calls refused");

  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations, colorScheme).toEqual([]);
  }

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export as CSV" }).click();
  const file = await readFile(await (await download).path(), "utf8");
  expect(file).toContain(`,${workspace},status,status,ann,0.25,EUR,6,1.5`);

  await page.setViewportSize({ width: 375, height: 700 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
