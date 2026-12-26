import { adminApi, expect, signIn, signInAs, test } from "./fixtures";

test("keeps the hosts of a workspace away from the others", async ({ page, workspace, viewer }) => {
  const host = `${workspace}.example.com`;
  await signIn(page);
  await page.goto("workspaces");
  await page.getByRole("link", { name: workspace }).click();
  await page.getByRole("link", { name: "Domains" }).click();
  await page.getByLabel("Specific domains").check();
  await page.getByRole("textbox", { name: "Domains" }).fill(host);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`The domains of ${workspace} are saved.`)).toBeVisible();

  // This route follows its workspace, so it needs no host.
  await adminApi("POST", `/v1/workspaces/${workspace}/services`, { name: "shop", host: "gateway" });
  await adminApi("POST", `/v1/workspaces/${workspace}/routes`, {
    name: "shop",
    service: "shop",
    paths: ["/"],
  });

  const other = `${workspace}-other`;
  await adminApi("POST", "/v1/workspaces", { name: other });
  try {
    await adminApi("POST", `/v1/workspaces/${other}/services`, { name: "thief", host: "gateway" });
    const roles = { [workspace]: "viewer", [other]: "editor" };
    await adminApi("PUT", `/v1/users/${viewer.name}`, { administrator: false, roles });
    await signInAs(page, viewer);
    await page.goto(`w/${other}/routes/+new?service=thief`);
    await page.getByLabel("Name", { exact: true }).fill("thief");
    await page.getByLabel("Hosts required without “Paths”").fill(host);
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.getByRole("alert")).toContainText(`The domain ${host} is reserved`);
    await page.goto(`w/${workspace}/routes/+new`);
    await expect(page.getByText(`serves these domains: ${host}.`)).toBeVisible();
  } finally {
    await adminApi("DELETE", `/v1/workspaces/${other}/services/thief`);
    await adminApi("DELETE", `/v1/workspaces/${other}`);
  }
});
