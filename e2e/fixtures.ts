import { randomUUID } from "node:crypto";
import { test as base, expect, type Page } from "@playwright/test";

const ADMIN_API = process.env.SOAIG_ADMIN_URL ?? "http://localhost:8001";
// Written by tools/stack.sh.
process.loadEnvFile(".env");
const TOKEN = process.env.SOAIG_ADMIN_TOKEN ?? "";

/** Calls the Admin API without the portal, to prepare and to check. */
export async function adminApi(method: string, path: string, body?: unknown, token = TOKEN) {
  const response = await fetch(`${ADMIN_API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
  return response.status === 204 ? undefined : response.json();
}

/**
 * Waits until every worker of the gateways runs the last configuration. The first
 * answer that shows a change only tells that one of them does.
 */
export async function gatewaysUpToDate() {
  const states = async () => {
    const { items } = await adminApi("GET", "/v1/data-planes");
    return items.map(({ state }: { state: string }) => state).filter((state: string) => state !== "offline");
  };
  await expect.poll(states, { timeout: 15_000 }).toEqual(["healthy"]);
}

export async function signIn(page: Page) {
  await page.goto("");
  await page.getByRole("button", { name: "Sign in with the administrator token" }).click();
  await page.getByLabel("Administrator token").fill(TOKEN);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Fleet" })).toBeVisible();
}

/** A user that only exists during the test. */
interface TestUser {
  name: string;
  password: string;
}

/** Opens a session with a name and a password, instead of the current one if any. */
export async function signInAs(page: Page, { name, password }: TestUser) {
  await page.goto("");
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await page.getByLabel("Username or email").fill(name);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Fleet" })).toBeVisible();
}

interface Fixtures {
  /** A workspace that only exists during the test. */
  workspace: string;
  /** Reads the workspace of the test, and nothing else. */
  viewer: TestUser;
  /** A cluster that serves the workspace of the test, without gateway. */
  cluster: string;
  /** Fails the test when the browser reports an error, such as a refusal of the security policy. */
  noBrowserError: undefined;
}

export const test = base.extend<Fixtures>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright requires this form
  workspace: async ({}, use) => {
    // The audit log never forgets: each run needs its own name.
    const name = `e2e-${randomUUID()}`;
    await adminApi("POST", "/v1/workspaces", { name });
    await use(name);
    const nothing = { services: [], routes: [], upstreams: [], consumers: [], keys: [], plugins: [] };
    await adminApi("PUT", `/v1/workspaces/${name}/config`, {
      format: "soaig/v1",
      workspace: name,
      ...nothing,
    });
    await adminApi("DELETE", `/v1/workspaces/${name}`);
  },
  viewer: async ({ workspace }, use) => {
    const user = { name: `viewer-${workspace}`, password: randomUUID() };
    await adminApi("POST", "/v1/users", { ...user, roles: { [workspace]: "viewer" } });
    await use(user);
    await adminApi("DELETE", `/v1/users/${user.name}`);
  },
  cluster: async ({ workspace }, use) => {
    const path = `/v1/clusters/${workspace}`;
    await adminApi("PUT", path, { workspaces: [workspace] });
    await use(workspace);
    await adminApi("DELETE", path);
  },
  noBrowserError: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        // The browser also reports the refusals of the Admin API, which are part of the tests.
        const isRefusal = /status of (401|409|422)/.test(message.text());
        // How the Admin API says that a workspace has no status page yet.
        const isNoneYet = message.location().url.endsWith("/status-page");
        if (message.type() === "error" && !isRefusal && !isNoneYet) errors.push(message.text());
      });
      await use(undefined);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
