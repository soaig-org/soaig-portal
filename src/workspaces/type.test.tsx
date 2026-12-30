import { cleanup, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

const groupsOf = (select: HTMLElement) =>
  within(select)
    .queryAllByRole("group")
    .map((group) => [group.getAttribute("label"), group.textContent]);

it("chooses the type of a workspace, then removes it", async () => {
  const { api, user } = openPortal("workspaces/staging?tab=type");
  await user.click(await screen.findByRole("radio", { name: "Production" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("The type of staging is saved.")).toBeTruthy();
  expect(api.bodies).toContain('{"type":"production"}');
  // Under the title, and in the menu.
  await expect.poll(() => screen.queryAllByText("Production", { selector: ".badge" })).toHaveLength(2);

  await user.click(screen.getByRole("radio", { name: "Without a type" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await expect.poll(() => api.types.staging).toBeNull();
  await expect.poll(() => screen.queryByText("Production", { selector: ".badge" })).toBeNull();
});

it("keeps production apart in the lists of workspaces", async () => {
  const api = new FakeAdminApi();
  api.workspaces = ["default", "dev", "shop", "staging"];
  api.types = { dev: "non-production", shop: "production", staging: "non-production" };
  openPortal("workspaces", api);
  await screen.findByRole("option", { name: "shop" });
  expect(groupsOf(screen.getByRole("combobox", { name: "Workspace" }))).toEqual([
    ["Production", "shop"],
    ["Non-production", "devstaging"],
    ["Without a type", "default"],
  ]);
  cleanup();

  api.types = {};
  openPortal("workspaces", api);
  await screen.findByRole("option", { name: "shop" });
  expect(groupsOf(screen.getByRole("combobox", { name: "Workspace" }))).toEqual([]);
});

it("shows the types to those who only read", async () => {
  const api = new FakeAdminApi();
  api.types = { staging: "production" };
  api.signInAs({ name: "carol", administrator: false, roles: { "*": "viewer" } });
  openPortal("workspaces", api);
  const staging = within(await screen.findByRole("row", { name: /^staging/ }));
  expect(staging.getByText("Production")).toBeTruthy();
  expect(within(screen.getByRole("row", { name: /^default/ })).queryByText("Production")).toBeNull();
  cleanup();
  openPortal("workspaces/staging", api);
  // Under the title, and in the menu.
  expect(await screen.findAllByText("Production", { selector: ".badge" })).toHaveLength(2);
  expect(screen.queryByRole("link", { name: "Type" })).toBeNull();
});
