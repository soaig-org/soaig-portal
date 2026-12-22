import type { Page } from "@playwright/test";
import { adminApi, expect, signIn, test } from "./fixtures";

const GROUP = "/e2e/editors";
const PERSON = "ada@example.com";

/** Signs in at the identity provider of the development stack. */
async function comeFromProvider(page: Page, group: string) {
  await page.getByRole("button", { name: "Sign in with Company" }).click();
  await page.getByLabel("Name").fill(PERSON);
  await page.getByLabel("Groups").fill(group);
  await page.getByRole("button", { name: "Continue" }).click();
}

test("signs in with the identity provider, with the rights of a group", async ({ page, workspace }) => {
  const newService = page.getByRole("link", { name: "New service" });

  await test.step("a group without rights does not open the door", async () => {
    await page.goto(`w/${workspace}/services`);
    await comeFromProvider(page, GROUP);
    await expect(page.getByText(/None of your groups has a role/)).toBeVisible();
  });

  await test.step("an administrator gives rights to the group", async () => {
    await signIn(page);
    await page.goto("users");
    await page.getByRole("link", { name: "New group" }).click();
    await page.getByLabel("Name").fill(GROUP);
    await page.getByRole("main").getByLabel(workspace).selectOption("Editor");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("link", { name: GROUP })).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
  });

  await test.step("its members come back to the page that they asked for", async () => {
    await page.goto(`w/${workspace}/services`);
    await comeFromProvider(page, GROUP);
    await expect(newService).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/portal/w/${workspace}/services$`));
    await page.getByRole("link", { name: `My account, ${PERSON}` }).click();
    await expect(page.getByText(/identity provider of your company/)).toBeVisible();
  });

  await test.step("a change of the group closes their session", async () => {
    await adminApi("DELETE", `/v1/groups/${encodeURIComponent(GROUP)}`);
    await expect(page.getByText("The session has ended. Sign in again.")).toBeVisible({ timeout: 15_000 });
    await adminApi("DELETE", `/v1/users/${encodeURIComponent(PERSON)}`);
  });
});
