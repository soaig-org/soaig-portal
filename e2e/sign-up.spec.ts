import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { adminApi, expect, signIn, test } from "./fixtures";

const MAILBOX = process.env.SOAIG_MAILBOX_URL ?? "http://localhost:9001";
const CLOSED = { enabled: false, email_domains: [], host_domain: "", plugins: null, cluster: null };

/** The link of the last email that an address received. */
async function linkFor(address: string): Promise<string> {
  let link: string | undefined;
  const read = async () => {
    const response = await fetch(`${MAILBOX}/${address}`);
    link = /\S+#sign-up=\S+/.exec(await response.text())?.[0];
    return link;
  };
  await expect.poll(read, { timeout: 15_000 }).toBeTruthy();
  return link ?? "";
}

async function checkAccess(page: Page) {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
}

/** The page still reads its workspace: it is left first, or it would report that the workspace is gone. */
async function removeWorkspace(page: Page, name: string) {
  await page.goto("about:blank");
  await adminApi("DELETE", `/v1/workspaces/${name}`);
}

test.afterEach(() => adminApi("PUT", "/v1/sign-up", CLOSED));

test("a person creates an account and works in their own workspace", async ({ page }) => {
  // The audit log never forgets: each run needs its own name.
  const name = `ann-${randomUUID().slice(0, 8)}`;
  const address = `${name}@example.com`;
  await signIn(page);
  await page.goto("sign-up");
  await page.getByLabel("Everyone in the domains below").check();
  await page.getByLabel("Email domains").fill("example.com");
  await page.getByLabel("Domain of the workspaces").fill("apis.example.com");
  await checkAccess(page);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("The sign-up is saved.")).toBeVisible();

  await page.evaluate(() => sessionStorage.clear());
  await page.goto("");
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Work email").fill(address);
  await checkAccess(page);
  await page.getByRole("button", { name: "Receive a link" }).click();
  await expect(page.getByText("Open the link that you receive")).toBeVisible();

  await page.goto("about:blank");
  await page.goto(await linkFor(address));
  await page.getByLabel("Your name, and the one of your workspace").fill(name);
  await page.getByLabel("First name").fill("Ann");
  await page.getByLabel("Last name").fill("Martin");
  const password = randomUUID();
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("The same password again").fill(password);
  await expect(page.getByText(`Your APIs will answer on ${name}.apis.example.com.`)).toBeVisible();
  await checkAccess(page);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page.getByRole("heading", { name: "Fleet" })).toBeVisible();

  await page.goto(`w/${name}/services`);
  await expect(page.getByRole("link", { name: "New service" }).first()).toBeVisible();
  expect(await adminApi("GET", `/v1/workspaces/${name}`)).toMatchObject({
    hosts: [`${name}.apis.example.com`],
    manager: name,
  });

  await removeWorkspace(page, name);
  await adminApi("DELETE", `/v1/users/${name}`);
});

test("a person of the identity provider creates their workspace, and finds it again", async ({ page }) => {
  const name = `ada-${randomUUID().slice(0, 8)}`;
  const address = `${name}@example.com`;
  await adminApi("PUT", "/v1/sign-up", {
    ...CLOSED,
    enabled: true,
    email_domains: ["example.com"],
    host_domain: "apis.example.com",
  });
  const comeFromProvider = async (button: string) => {
    await page.getByRole("button", { name: button }).click();
    await page.getByLabel("Name").fill(address);
    await page.getByRole("button", { name: "Continue" }).click();
  };

  await page.goto("");
  await page.getByRole("button", { name: "Create an account" }).click();
  await checkAccess(page);
  await comeFromProvider("Sign up with Company");
  await page.getByLabel("Name of your workspace").fill(name);
  await expect(page.getByText(`Your APIs will answer on ${name}.apis.example.com.`)).toBeVisible();
  await checkAccess(page);
  await page.getByRole("button", { name: "Create my workspace" }).click();
  await expect(page.getByRole("heading", { name: "Fleet" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await comeFromProvider("Sign in with Company");
  await expect(page.getByRole("heading", { name: "Fleet" })).toBeVisible();
  await page.goto(`w/${name}/services`);
  await expect(page.getByRole("link", { name: "New service" }).first()).toBeVisible();

  await removeWorkspace(page, name);
  await adminApi("DELETE", `/v1/users/${encodeURIComponent(address)}`);
});
