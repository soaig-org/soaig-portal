import AxeBuilder from "@axe-core/playwright";
import { adminApi, expect, gatewaysUpToDate, signIn, test } from "./fixtures";

const GATEWAY = process.env.SOAIG_GATEWAY_URL ?? "http://localhost:8000";

test("follows the tokens of a consumer until its quota is used up", async ({ page, workspace }) => {
  await adminApi("PUT", `/v1/workspaces/${workspace}/config`, {
    format: "soaig/v1",
    workspace,
    services: [{ name: "llm", host: "llm.internal", port: 80 }],
    routes: [{ name: "llm", service: "llm", paths: [`/${workspace}`] }],
    consumers: [{ name: "ann" }],
    plugins: [
      { name: "keys", plugin: "key-auth", service: "llm" },
      { name: "models", plugin: "llm-proxy", service: "llm", config: { format: "openai" } },
      {
        name: "ann-quota",
        plugin: "token-budget",
        service: "llm",
        consumer: "ann",
        config: { budgets: [{ window: "month", tokens: 1000 }], expected_output: 1000 },
      },
      // Answers without a consumption: the quota keeps its estimate.
      { name: "answer", plugin: "mock", service: "llm", config: { status: 200, body: "{}" } },
    ],
  });
  const { key } = await adminApi("POST", `/v1/workspaces/${workspace}/keys`, {
    name: "ann",
    consumer: "ann",
  });
  await gatewaysUpToDate();
  const ask = async () => {
    const response = await fetch(`${GATEWAY}/${workspace}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": key },
      body: JSON.stringify({ model: "small" }),
    });
    return response.status;
  };
  expect(await ask()).toBe(200);
  expect(await ask()).toBe(429);

  await signIn(page);
  await page.goto(`quotas?workspace=${workspace}`);
  // The gateway reports every 10 seconds, and the page reads as often.
  const row = page.getByRole("row", { name: /^ann/ });
  await expect(row).toContainText("Used up", { timeout: 30_000 });
  await expect(row).toContainText("of 1,000");

  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations, colorScheme).toEqual([]);
  }
  await page.setViewportSize({ width: 375, height: 700 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  await row.getByRole("link", { name: "ann-quota" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("ann-quota");
});
