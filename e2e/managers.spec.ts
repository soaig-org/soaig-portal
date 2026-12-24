import { adminApi, expect, signIn, signInAs, test } from "./fixtures";

test("tells who manages a workspace to those who read it", async ({ page, workspace, viewer }) => {
  const email = `${viewer.name}@example.com`;
  await adminApi("PUT", `/v1/users/${viewer.name}`, {
    administrator: false,
    roles: { [workspace]: "viewer" },
    first_name: "Ada",
    last_name: "Lovelace",
    email,
  });
  await signIn(page);
  await page.goto(`workspaces/${workspace}?tab=manager`);
  await page.getByLabel("Manager", { exact: true }).selectOption(viewer.name);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`The manager of ${workspace} is saved.`)).toBeVisible();

  await signInAs(page, viewer);
  await page.goto("workspaces");
  const link = page.getByRole("link", { name: "Send an email to Ada Lovelace" });
  await expect(link).toHaveAttribute("href", `mailto:${email}`);
});
