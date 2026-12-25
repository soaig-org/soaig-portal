import { adminApi, expect, signIn, signInAs, test } from "./fixtures";

test("lets an administrator choose the plugins of a workspace", async ({ page, workspace, viewer }) => {
  await adminApi("POST", `/v1/workspaces/${workspace}/plugins`, { name: "ids", plugin: "correlation-id" });
  await signIn(page);
  await page.goto(`workspaces/${workspace}?tab=allowed-plugins`);
  await page.getByLabel("Chosen plugins").check();
  await expect(page.getByRole("checkbox", { name: /correlation-id/ })).toBeDisabled();
  // The categories stand side by side, or the list is too long to read.
  const authorization = await page.getByRole("group", { name: "authorization" }).boundingBox();
  const authentication = await page.getByRole("group", { name: "authentication" }).boundingBox();
  expect(authentication?.x).toBeGreaterThan(authorization?.x ?? Number.POSITIVE_INFINITY);
  await page.getByRole("checkbox", { name: "key-auth" }).check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`The plugins of ${workspace} are saved.`)).toBeVisible();
  await page.goto("workspaces");
  await expect(
    page.getByRole("row", { name: workspace }).getByRole("cell", { name: "2", exact: true }),
  ).toBeVisible();

  await adminApi("PUT", `/v1/users/${viewer.name}`, {
    administrator: false,
    roles: { [workspace]: "editor" },
  });
  await signInAs(page, viewer);
  await page.goto(`w/${workspace}/plugins/+new`);
  await expect(page.getByText("An administrator chose the plugins of this workspace.")).toBeVisible();
  await expect(page.locator(".catalog .card strong")).toHaveText(["correlation-id", "key-auth"], {
    useInnerText: true,
  });

  // The catalogue only hides them: the control plane is what refuses the others.
  const other = adminApi("POST", `/v1/workspaces/${workspace}/plugins`, { name: "p", plugin: "prometheus" });
  await expect(other).rejects.toThrow("may not use the plugin prometheus");
});
