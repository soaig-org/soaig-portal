import { createHmac, randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { adminApi, expect, signIn, test } from "./fixtures";

const MAILBOX = process.env.SOAIG_MAILBOX_URL ?? "http://localhost:9001";
const PERIOD = 30_000;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** What an authenticator application computes (RFC 6238). Each code works once: ahead gives the next one. */
function codeOf(secret: string, ahead = 0): string {
  const bits = [...secret].map((letter) => ALPHABET.indexOf(letter).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)));
  const step = Buffer.alloc(8);
  step.writeBigInt64BE(BigInt(Math.floor(Date.now() / PERIOD) + ahead));
  const hash = createHmac("sha1", key).update(step).digest();
  const value = hash.readUInt32BE((hash.at(-1) ?? 0) & 0xf) & 0x7fffffff;
  return String(value % 1_000_000).padStart(6, "0");
}

/** The code of the last email that an address received. */
async function codeFor(address: string): Promise<string> {
  let code: string | undefined;
  const read = async () => {
    const response = await fetch(`${MAILBOX}/${address}`);
    code = /Your code is (\d{6})/.exec(await response.text())?.[1];
    return code;
  };
  await expect.poll(read, { timeout: 15_000 }).toBeTruthy();
  return code ?? "";
}

async function checkAccess(page: Page) {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
}

async function givePassword(page: Page, { name, password }: { name: string; password: string }) {
  await page.goto("");
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await page.getByLabel("Username or email").fill(name);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

async function giveCode(page: Page, code: string, label = "Six-digit code") {
  await page.getByLabel(label).fill(code);
  await page.getByRole("button", { name: "Continue" }).click();
}

const isInside = (page: Page) => expect(page.getByRole("heading", { name: "Fleet" })).toBeVisible();

const person = { name: "", password: "" };

test.beforeEach(async () => {
  // The audit log never forgets: each run needs its own name.
  person.name = `ann-${randomUUID().slice(0, 8)}`;
  person.password = randomUUID();
  const email = `${person.name}@example.com`;
  await adminApi("POST", "/v1/users", { ...person, email, roles: { "*": "viewer" } });
});

test.afterEach(async () => {
  await adminApi("PUT", "/v1/second-factor", { methods: [] });
  await adminApi("DELETE", `/v1/users/${person.name}`);
});

test("a person adds an application at the first sign in, then loses it", async ({ page }) => {
  await signIn(page);
  await page.goto("second-factor");
  await page.getByLabel("Authenticator application").check();
  await checkAccess(page);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("The two-factor authentication is saved.")).toBeVisible();

  await givePassword(page, person);
  await expect(page.getByRole("img", { name: "QR code" })).toBeVisible();
  await checkAccess(page);
  const key = await page.locator(".secret code").textContent();
  const secret = (key ?? "").replaceAll(" ", "");
  await giveCode(page, codeOf(secret));
  const recoveryCodes = page.locator(".recovery-codes li");
  await expect(recoveryCodes).toHaveCount(10);
  await checkAccess(page);
  const recoveryCode = (await recoveryCodes.first().textContent()) ?? "";
  await page.getByRole("button", { name: "I have saved them" }).click();
  await isInside(page);

  await givePassword(page, person);
  await giveCode(page, codeOf(secret, 1));
  await isInside(page);

  await givePassword(page, person);
  await page.getByRole("button", { name: "Use a recovery code" }).click();
  await checkAccess(page);
  await giveCode(page, recoveryCode, "Recovery code");
  await isInside(page);
  await page.goto("account");
  await expect(page.getByText("Recovery codes left: 9.")).toBeVisible();

  await page.evaluate(() => sessionStorage.clear());
  await signIn(page);
  await page.goto(`users/${person.name}`);
  await page.getByRole("button", { name: "Remove the application" }).click();
  await checkAccess(page);
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.getByText(`The application of ${person.name} is removed.`)).toBeVisible();
  await givePassword(page, person);
  await expect(page.getByRole("img", { name: "QR code" })).toBeVisible();
});

test("a person receives a code by email, then prefers an application", async ({ page }) => {
  await adminApi("PUT", "/v1/second-factor", { methods: ["app", "email"] });
  await givePassword(page, person);
  await expect(page.getByText(/We sent a code to/)).toBeVisible();
  await checkAccess(page);
  const code = await codeFor(`${person.name}@example.com`);
  await giveCode(page, code === "000000" ? "000001" : "000000");
  await expect(page.getByText("is wrong, or was already used")).toBeVisible();
  await giveCode(page, code);
  await isInside(page);

  await page.goto("account");
  await page.getByRole("button", { name: "Add an application" }).click();
  await page.getByRole("dialog").getByLabel("Current password").fill(person.password);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("img", { name: "QR code" })).toBeVisible();
  await expect(page.getByRole("dialog").locator(":focus")).toHaveCount(1);
  await checkAccess(page);
  const key = await page.getByRole("dialog").locator(".secret code").textContent();
  await giveCode(page, codeOf((key ?? "").replaceAll(" ", "")));
  await page.getByRole("button", { name: "I have saved them" }).click();
  await expect(page.getByText("Recovery codes left: 10.")).toBeVisible();

  await givePassword(page, person);
  await expect(page.getByText("Open your authenticator application.")).toBeVisible();
});
