import AxeBuilder from "@axe-core/playwright";
import { adminApi, expect, gatewaysUpToDate, signIn, test } from "./fixtures";

const GATEWAY = process.env.SOAIG_GATEWAY_URL ?? "http://localhost:8000";

test("shows the requests as they arrive, and filters them", async ({ page, workspace }) => {
  await adminApi("PUT", `/v1/workspaces/${workspace}/config`, {
    format: "soaig/v1",
    workspace,
    services: [{ name: "api", host: "api.internal", port: 80 }],
    routes: ["orders", "returns"].map((name) => ({ name, service: "api", paths: [`/${workspace}/${name}`] })),
    plugins: [{ name: "answer", plugin: "mock", config: { status: 200, body: "ok" } }],
  });
  await gatewaysUpToDate();
  await signIn(page);
  await page.getByRole("link", { name: "Live requests" }).click();
  await expect(page.getByRole("heading", { name: "Waiting for requests" })).toBeVisible();

  const main = page.getByRole("main");
  const row = (name: string) => main.getByRole("button", { name: `GET /${workspace}/${name}` }).first();
  const send = (name: string) => fetch(`${GATEWAY}/${workspace}/${name}?token=secret`);
  // The gateway needs a moment to learn that somebody watches.
  await expect(async () => {
    await send("orders");
    await send("returns");
    await expect(row("orders")).toBeVisible({ timeout: 1500 });
    await expect(row("returns")).toBeVisible();
  }).toPass({ timeout: 15_000 });
  await expect(main.getByText("secret")).toHaveCount(0);

  await main.getByLabel("Workspace").selectOption(workspace);
  await main.getByLabel("Route").selectOption("orders");
  await expect(row("returns")).toHaveCount(0);
  await main.getByRole("button", { name: "Pause" }).click();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const { violations } = await new AxeBuilder({ page })
      .options({ rules: { "target-size": { enabled: true } } })
      .analyze();
    expect(violations, colorScheme).toEqual([]);
  }
  await main.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByRole("heading", { name: "Paused" })).toBeVisible();
});
