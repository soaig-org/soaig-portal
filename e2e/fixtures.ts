import { test as base, expect, type Page } from "@playwright/test";

const ADMIN_API = process.env.SOAIG_ADMIN_URL ?? "http://localhost:8001";
// Written by tools/stack.sh.
process.loadEnvFile(".env");
const TOKEN = process.env.SOAIG_ADMIN_TOKEN ?? "";

/** Calls the Admin API without the portal, to prepare and to check. */
export async function adminApi(method: string, path: string, body?: unknown) {
  const response = await fetch(`${ADMIN_API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
  return response.status === 204 ? undefined : response.json();
}

export async function signIn(page: Page) {
  await page.goto("");
  await page.getByLabel("Administrator token").fill(TOKEN);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Fleet" })).toBeVisible();
}

interface Fixtures {
  /** A workspace that only exists during the test. */
  workspace: string;
  /** Fails the test when the browser reports an error, such as a refusal of the security policy. */
  noBrowserError: undefined;
}

export const test = base.extend<Fixtures>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright requires this form
  workspace: async ({}, use, { testId }) => {
    const name = `e2e-${testId}`;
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
  noBrowserError: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        // The browser also reports the refusals of the Admin API, which are part of the tests.
        const isRefusal = message.text().includes("status of 422");
        if (message.type() === "error" && !isRefusal) errors.push(message.text());
      });
      await use(undefined);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
