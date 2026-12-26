import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { adminApi, expect, test } from "./fixtures";

/** The end of the link that the control plane writes. */
function fragment(): string {
  const command = ["compose", "exec", "-T", "control-plane", "soaig-control-plane", "admin-link"];
  const output = execFileSync("docker", command, { encoding: "utf8" });
  return /#admin-link=\S+/.exec(output)?.[0] ?? "";
}

test("an administrator enters with the link of the control plane, once", async ({ page }) => {
  // The audit log never forgets: each run needs its own name.
  const name = `ada-${randomUUID().slice(0, 8)}`;
  const link = fragment();
  const fill = async () => {
    const password = randomUUID();
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByLabel("The same password again").fill(password);
  };

  await page.goto(link);
  await fill();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("link", { name: `My account, ${name}` })).toBeVisible();
  expect(await adminApi("GET", `/v1/users/${name}`)).toMatchObject({ administrator: true });

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto(link);
  await fill();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("alert")).toContainText("The link is wrong, was used, or has expired.");

  await adminApi("DELETE", `/v1/users/${name}`);
});
