import { screen, waitFor, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

it("creates a workspace", async () => {
  const { api, user } = openPortal("workspaces");
  await user.type(await screen.findByLabelText("New workspace"), "qa");
  await user.click(screen.getByRole("button", { name: "Create" }));
  expect(await screen.findByRole("link", { name: "qa" })).toBeTruthy();
  expect(api.workspaces).toContain("qa");
});

it("explains why a workspace is refused", async () => {
  const { api, user } = openPortal("workspaces");
  api.fail("POST /v1/workspaces", 409, "An object with this name already exists.");
  await user.type(await screen.findByLabelText("New workspace"), "staging");
  await user.click(screen.getByRole("button", { name: "Create" }));
  expect(await screen.findByText("An object with this name already exists.")).toBeTruthy();
});

it("deletes a workspace, but never the default one", async () => {
  const { user } = openPortal("workspaces");
  await user.click(await screen.findByRole("button", { name: "Delete staging" }));
  expect(screen.queryByRole("button", { name: "Delete default" })).toBeNull();
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(screen.queryByRole("link", { name: "staging" })).toBeNull());
});

it("switches from one workspace to another on the same page", async () => {
  const { user } = openPortal("w/default/routes");
  const select = await screen.findByLabelText("Workspace");
  await screen.findByRole("option", { name: "staging" });
  await user.selectOptions(select, "staging");
  expect(location.pathname).toBe("/portal/w/staging/routes");
  await user.click(screen.getByRole("link", { name: "Configuration" }));
  await user.selectOptions(select, "default");
  expect(location.pathname).toBe("/portal/w/default/+configuration");
});

it("remembers the last workspace on the other pages", async () => {
  localStorage.setItem("soaig.workspace", "staging");
  openPortal();
  const link = await screen.findByRole("link", { name: "Services" });
  expect(link.getAttribute("href")).toBe("/portal/w/staging/services");
});

it("opens a workspace that the user may read", async () => {
  const api = new FakeAdminApi();
  api.workspaces = ["staging"];
  api.signInAs({ name: "carol", administrator: false, roles: { staging: "viewer" } });
  openPortal("workspaces", api);
  await screen.findByRole("link", { name: "staging" });
  expect(screen.getByRole("link", { name: "Services" }).getAttribute("href")).toBe(
    "/portal/w/staging/services",
  );
  expect(screen.queryByLabelText("New workspace")).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete staging" })).toBeNull();
});

it("goes back to the default workspace when the last one is gone", async () => {
  localStorage.setItem("soaig.workspace", "deleted");
  openPortal();
  await screen.findByRole("option", { name: "staging" });
  const link = screen.getByRole("link", { name: "Services" });
  expect(link.getAttribute("href")).toBe("/portal/w/default/services");
});
