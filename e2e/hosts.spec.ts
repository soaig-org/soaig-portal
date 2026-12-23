import { adminApi, expect, signIn, signInAs, test } from "./fixtures";

test("keeps the hosts of a workspace away from the others", async ({ page, workspace, viewer }) => {
  const host = `${workspace}.example.com`;
  await signIn(page);
  await page.goto("workspaces");
  await page.getByRole("button", { name: `Hosts of ${workspace}` }).click();
  await page.getByLabel("Only serve some hosts").check();
  await page.getByLabel("Hosts", { exact: true }).fill(host);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("cell", { name: host })).toBeVisible();

  const other = `${workspace}-other`;
  await adminApi("POST", "/v1/workspaces", { name: other });
  try {
    await adminApi("POST", `/v1/workspaces/${other}/services`, { name: "thief", host: "gateway" });
    const roles = { [workspace]: "viewer", [other]: "editor" };
    await adminApi("PUT", `/v1/users/${viewer.name}`, { administrator: false, roles });
    await signInAs(page, viewer);
    await page.goto(`w/${other}/routes/+new?service=thief`);
    await page.getByLabel("Name", { exact: true }).fill("thief");
    await page.getByLabel("Hosts optional").fill(host);
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.getByRole("alert")).toContainText(`may not serve ${host}, which is reserved`);
    await page.goto(`w/${workspace}/routes/+new`);
    await expect(page.getByText(`limits this workspace to these hosts: ${host}.`)).toBeVisible();
  } finally {
    await adminApi("DELETE", `/v1/workspaces/${other}/services/thief`);
    await adminApi("DELETE", `/v1/workspaces/${other}`);
  }
});
