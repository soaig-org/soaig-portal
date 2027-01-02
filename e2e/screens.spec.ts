import AxeBuilder from "@axe-core/playwright";
import { adminApi, expect, gatewaysUpToDate, signIn, signInAs, test } from "./fixtures";

const GATEWAY = process.env.SOAIG_GATEWAY_URL ?? "http://localhost:8000";

const declaration = {
  format: "soaig/v1",
  upstreams: [
    { name: "pool", targets: [{ host: "gateway", port: 8100 }], health_check: { path: "/health" } },
  ],
  services: [{ name: "orders", host: "gateway", upstream: "pool" }],
  routes: [
    { name: "orders", service: "orders", hosts: ["screens.example.com"], headers: { "X-Env": ["test"] } },
    { name: "world", service: "orders", paths: ["/world"] },
  ],
  consumers: [{ name: "app", groups: ["partners"] }],
  plugins: [
    { name: "countries", plugin: "geoip", route: "world", config: {} },
    { name: "cors", plugin: "cors", route: "orders", config: { origins: ["*"] } },
    {
      name: "orders-mcp",
      plugin: "mcp",
      service: "orders",
      config: { tools: [{ name: "listOrders", description: "Lists the orders.", path: "/orders" }] },
    },
    { name: "mapper", plugin: "data-mapper", route: "orders", config: { response: { filter: "{ id }" } } },
  ],
};

for (const colorScheme of ["light", "dark"] as const) {
  test(`every screen is accessible, ${colorScheme}`, async ({ page, workspace, viewer, cluster }) => {
    test.slow();
    await adminApi("PUT", `/v1/workspaces/${workspace}/config`, { ...declaration, workspace });
    await gatewaysUpToDate();
    await fetch(`${GATEWAY}/world`);
    await page.emulateMedia({ colorScheme });
    const check = async (screen: string) => {
      await expect(page.getByText("Loading…")).toHaveCount(0);
      const { violations } = await new AxeBuilder({ page })
        .options({ rules: { "target-size": { enabled: true } } })
        .analyze();
      expect(violations, screen).toEqual([]);
    };

    await page.goto("");
    await check("sign in");
    await signIn(page);
    // Two reports of the gateway draw the chart.
    await expect(page.getByRole("slider")).toBeVisible({ timeout: 40_000 });
    // This computer has no country: only the table can show it.
    await expect(page.getByRole("row", { name: /Unknown country/ })).toBeVisible();
    await check("fleet");
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog")).toBeVisible();
    await check("command palette");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Reduce the menu" }).click();
    await check("narrow menu");
    await page.getByRole("button", { name: "Widen the menu" }).click();

    for (const path of [
      "gateways/gateway-1",
      "gateways/+new",
      "infrastructure",
      "workspaces",
      "users",
      "users/+new",
      "sign-up",
      "groups/+new",
      "clusters",
      "clusters/+new",
      `clusters/${cluster}`,
      `users/${viewer.name}`,
      `users/${viewer.name}?tab=role`,
      "account",
      `audit?workspace=${workspace}`,
      `w/${workspace}/services`,
      `w/${workspace}/services/orders`,
      `w/${workspace}/services/orders/+mcp`,
      `w/${workspace}/routes/orders`,
      `w/${workspace}/services/orders?tab=routes`,
      `w/${workspace}/routes/orders?tab=plugins`,
      `w/${workspace}/routes/orders?tab=plugins&plugin=cors`,
      `w/${workspace}/routes/orders?tab=plugins&plugin=%2Bnew`,
      `workspaces/${workspace}`,
      `workspaces/${workspace}?tab=alerts`,
      `workspaces/${workspace}?tab=status-page`,
      `workspaces/${workspace}?tab=type`,
      `workspaces/${workspace}?tab=manager`,
      "alerts",
      "marketplace",
      "settings",
      "settings?gateway=gateway-1",
      `w/${workspace}/upstreams/pool`,
      `w/${workspace}/consumers/app`,
      `w/${workspace}/keys`,
      `w/${workspace}/keys/+new`,
      `w/${workspace}/plugins`,
      `w/${workspace}/plugins/+new`,
      `w/${workspace}/plugins/cors`,
      `w/${workspace}/plugins/orders-mcp`,
      `w/${workspace}/plugins/mapper`,
      `w/${workspace}/+configuration`,
      `w/${workspace}/+compare?with=default`,
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await check(path);
    }
    await page.goto(`w/${workspace}/routes/orders`);
    await page.getByRole("button", { name: "Code" }).click();
    await expect(page.getByRole("dialog", { name: "The same in code" })).toBeVisible();
    await check("code of an object");
    await page.goto("gateways/+new");
    await page.getByLabel("Name of the gateway").fill(workspace);
    await page.getByRole("button", { name: "Create a token" }).click();
    await expect(page.getByRole("dialog", { name: "Start this gateway" })).toBeVisible();
    await check("command of a new gateway");
    await page.goto("gateways/+new");
    await check("join tokens");
    await adminApi("DELETE", `/v1/join-tokens/${workspace}`);
    await page.goto(`workspaces/${workspace}?tab=domains`);
    await page.getByLabel("Specific domains").check();
    await check("domains of a workspace");
    await adminApi("PUT", `/v1/workspaces/${workspace}`, { hosts: ["screens.example.com"] });
    await page.goto(`workspaces/${workspace}?tab=certificates`);
    await page.getByLabel("Only the clients that have a certificate").check();
    await check("certificates of a workspace");
    await page.getByRole("button", { name: "Add a certificate" }).click();
    await check("new certificate");
    await page.goto(`workspaces/${workspace}?tab=allowed-plugins`);
    await page.getByLabel("Chosen plugins").check();
    await check("plugins of a workspace");
    await page.goto(`audit?workspace=${workspace}`);
    await page.getByRole("button", { name: "Details of route/orders" }).click();
    await check("details of a change");

    await signInAs(page, viewer);
    for (const path of [
      "account",
      `w/${workspace}/routes/orders`,
      `workspaces/${workspace}?tab=domains`,
      `w/${workspace}/+configuration`,
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await check(`${path}, for a viewer`);
    }
  });
}

test("fits a phone", async ({ page, workspace }) => {
  await adminApi("PUT", `/v1/workspaces/${workspace}/config`, { ...declaration, workspace });
  await page.setViewportSize({ width: 375, height: 700 });
  await signIn(page);
  await page.getByLabel("Theme").selectOption("dark");
  await expect(page.getByRole("link", { name: /^My account/ })).toBeVisible();
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("link", { name: "Routes" }).click();
  await expect(page.getByRole("heading", { name: "Routes" })).toBeVisible();
  for (const path of [
    "",
    "?tab=requests",
    `w/${workspace}/services/orders/+mcp`,
    "infrastructure",
    `w/${workspace}/plugins`,
    `w/${workspace}/routes/orders?tab=plugins`,
    `w/${workspace}/upstreams/pool`,
    `w/${workspace}/+configuration`,
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("keeps the addresses readable on a phone", async ({ page, workspace }) => {
  await adminApi("PUT", `/v1/workspaces/${workspace}/config`, { ...declaration, workspace });
  await page.setViewportSize({ width: 375, height: 700 });
  await signIn(page);
  await page.goto(`w/${workspace}/services`);
  const address = await page.getByText("http://gateway").boundingBox();
  expect(address?.width).toBeGreaterThan(150);

  await page.goto(`w/${workspace}/upstreams/pool`);
  const host = await page.getByLabel("Host", { exact: true }).boundingBox();
  const port = await page.getByLabel("Port", { exact: true }).boundingBox();
  expect(host?.width).toBeGreaterThan(port?.width ?? 0);
});

test("does not cut the button that copies a new key", async ({ page, workspace }) => {
  await adminApi("PUT", `/v1/workspaces/${workspace}/config`, { ...declaration, workspace });
  await signIn(page);
  await page.getByLabel("Language").selectOption("fr");
  await page.goto(`w/${workspace}/keys/+new?consumer=app`);
  await page.getByLabel("Nom", { exact: true }).fill("app-key");
  await page.getByRole("button", { name: "Créer" }).click();
  const label = page.getByRole("dialog").getByText("Copier", { exact: true });
  const lines = await label.evaluate((element) => {
    const text = document.createRange();
    text.selectNodeContents(element);
    return text.getClientRects().length;
  });
  expect(lines).toBe(1);
});

test("closes the command palette with a click beside it", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: /^Go to/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("heading").click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).toHaveCount(0);
});

test("gives the focus back to the button that opened a window", async ({ page }) => {
  await signIn(page);
  const button = page.getByRole("button", { name: /^Go to/ });
  await button.press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button).toBeFocused();
});

test("never hides what has the focus behind the menu of a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await signIn(page);
  await page.getByRole("button", { name: "Menu" }).press("Enter");
  const menu = page.getByRole("navigation", { name: "Main" });
  await menu.getByRole("link").last().press("Tab");
  await expect(menu).toBeHidden();
  await expect(page.locator("main :focus")).toBeVisible();
});

test("saves with one click when the text being typed makes the form grow", async ({ page, workspace }) => {
  await signIn(page);
  await page.goto(`w/${workspace}/plugins/+new?plugin=acl`);
  await page
    .getByLabel("Allow optional")
    .fill("customers partners employees administrators contractors auditors");
  await page.getByRole("button", { name: "Create" }).click();
  await expect(page.getByText("acl is created")).toBeVisible();
});

test("asks before the back button of the browser loses changes", async ({ page, workspace }) => {
  await adminApi("POST", `/v1/workspaces/${workspace}/services`, { name: "orders", host: "orders.internal" });
  await signIn(page);
  await page.goto(`w/${workspace}/services`);
  await page.getByRole("link", { name: "orders", exact: true }).click();
  await page.getByLabel("Host", { exact: true }).fill("new.internal");
  await page.goBack();
  const question = page.getByRole("dialog", { name: "Leave without saving?" });
  await question.getByRole("button", { name: "Keep editing" }).click();
  await expect(page.getByLabel("Host", { exact: true })).toHaveValue("new.internal");
  await page.goBack();
  await question.getByRole("button", { name: "Leave without saving" }).click();
  await expect(page.getByRole("heading", { name: "Services" })).toBeVisible();
});

test("moves nothing without an end", async ({ page }) => {
  await page.goto("");
  await expect(page.getByRole("main")).toBeVisible();
  const ends = await page.evaluate(() =>
    document.getAnimations().map((animation) => Number(animation.effect?.getComputedTiming().endTime)),
  );
  expect(ends.length).toBeGreaterThan(0);
  expect(Math.max(...ends)).toBeLessThanOrEqual(5000);
});
