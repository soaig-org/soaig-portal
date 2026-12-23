import AxeBuilder from "@axe-core/playwright";
import { adminApi, expect, gatewaysUpToDate, signIn, test } from "./fixtures";

const GATEWAY = process.env.SOAIG_GATEWAY_URL ?? "http://localhost:8000";
const ATTACK = encodeURIComponent("1' OR '1'='1");

test("shows a banned address, then lets it in again", async ({ page, workspace }) => {
  const plugins = [
    { name: "answer", plugin: "mock", route: "notes", config: { status: 200, body: "ok" } },
    { name: "ban", plugin: "ban", config: { attacks: 2, private_addresses: true } },
  ];
  const configure = async (...waf: object[]) => {
    await adminApi("PUT", `/v1/workspaces/${workspace}/config`, {
      format: "soaig/v1",
      workspace,
      services: [{ name: "api", host: "api.internal", port: 80 }],
      routes: [{ name: "notes", service: "api", paths: [`/${workspace}`] }],
      plugins: [...plugins, ...waf],
    });
    await gatewaysUpToDate();
  };
  const codeOf = async (query: string) => {
    const response = await fetch(`${GATEWAY}/${workspace}/notes?${query}`);
    return response.ok ? "ok" : (await response.json()).error.code;
  };

  await configure();
  await signIn(page);
  await page.goto(`security?workspace=${workspace}`);
  await expect(page.getByRole("alert")).toContainText("These plugins ban nobody");

  await configure({ name: "firewall", plugin: "waf", route: "notes", config: { mode: "block" } });
  expect(await codeOf(`id=${ATTACK}`)).toBe("request_blocked");
  expect(await codeOf(`id=${ATTACK}`)).toBe("request_blocked");
  await expect.poll(() => codeOf("id=1")).toBe("address_banned");

  await page.reload();
  await page.getByRole("link", { name: "Banned addresses" }).click();
  // The gateway reports every 10 seconds, and the page reads as often.
  const lift = page.getByRole("button", { name: /^Lift the ban of/ });
  await expect(lift).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("alert")).toHaveCount(0);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations, colorScheme).toEqual([]);
  }
  await page.setViewportSize({ width: 375, height: 700 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  await lift.click();
  await expect(page.getByText(/^The ban of .* is lifted/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "No address is banned" })).toBeVisible();
  await expect.poll(() => codeOf("id=1")).toBe("ok");
});
