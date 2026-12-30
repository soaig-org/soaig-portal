import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

it("creates a workspace, and opens it", async () => {
  const { api, user } = openPortal("workspaces");
  await user.type(await screen.findByLabelText("New workspace"), "qa");
  await user.selectOptions(screen.getByLabelText("Type"), "Non-production");
  await user.click(screen.getByRole("button", { name: "Create" }));
  expect(await screen.findByRole("heading", { name: "Services" })).toBeTruthy();
  expect(location.pathname).toBe("/portal/w/qa/services");
  expect(await screen.findByRole("option", { name: "qa" })).toBeTruthy();
  expect(api.workspaces).toContain("qa");
  expect(api.types.qa).toBe("non-production");
});

it("counts the services of each workspace, and says when a count is unknown", async () => {
  const api = new FakeAdminApi();
  api.fail("GET /v1/workspaces/staging/services?limit=1000", 500, "Not now.");
  openPortal("workspaces", api);
  const row = async (name: RegExp) => within(await screen.findByRole("row", { name }));
  expect(await (await row(/^default/)).findByRole("cell", { name: "1" })).toBeTruthy();
  expect((await row(/^staging/)).getByRole("cell", { name: "–" })).toBeTruthy();
});

it("leads to the workspaces from the menu", async () => {
  const { user } = openPortal();
  await user.click(await screen.findByRole("link", { name: "Manage the workspaces" }));
  expect(location.pathname).toBe("/portal/workspaces");
});

it("explains why a workspace is refused", async () => {
  const { api, user } = openPortal("workspaces");
  api.fail("POST /v1/workspaces", 409, "An object with this name already exists.");
  await user.type(await screen.findByLabelText("New workspace"), "staging");
  await user.selectOptions(screen.getByLabelText("Type"), "Production");
  await user.click(screen.getByRole("button", { name: "Create" }));
  expect(await screen.findByText("An object with this name already exists.")).toBeTruthy();
});

it("deletes a workspace, but never the default one", async () => {
  openPortal("workspaces/default");
  await screen.findByRole("link", { name: "Add a plugin" });
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  cleanup();

  const { api, user } = openPortal("workspaces/staging");
  await user.click(await screen.findByRole("button", { name: "Delete" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Delete" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(location.pathname).toBe("/portal/workspaces"));
  expect(api.workspaces).toEqual(["default"]);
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
  await user.click(screen.getByRole("link", { name: "Manage the workspaces" }));
  await user.click(await screen.findByRole("link", { name: "default" }));
  await user.selectOptions(select, "staging");
  expect(location.pathname).toBe("/portal/workspaces/staging");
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
  cleanup();
  openPortal("workspaces/staging?tab=domains", api);
  expect(await screen.findByText("Only an administrator can change this.")).toBeTruthy();
  expect(screen.getByRole<HTMLInputElement>("radio", { name: "All the traffic" }).matches(":disabled")).toBe(
    true,
  );
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
});

it("goes back to the default workspace when the last one is gone", async () => {
  localStorage.setItem("soaig.workspace", "deleted");
  openPortal();
  await screen.findByRole("option", { name: "staging" });
  const link = screen.getByRole("link", { name: "Services" });
  expect(link.getAttribute("href")).toBe("/portal/w/default/services");
});

it("says that a workspace does not exist", async () => {
  openPortal("workspaces/unknown");
  expect(await screen.findByText("This object does not exist.")).toBeTruthy();
});

it("gives domains to a workspace, then all the traffic again", async () => {
  const { api, user } = openPortal("workspaces/staging?tab=domains");
  await user.click(await screen.findByLabelText("Specific domains"));
  await user.type(
    screen.getByRole("textbox", { name: "Domains" }),
    "staging.example.com{Enter}*.staging.example.com, staging.example.com",
  );
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("The domains of staging are saved.")).toBeTruthy();
  expect(api.requests).toContain("PUT /v1/workspaces/staging");
  expect(api.hosts.staging).toEqual(["staging.example.com", "*.staging.example.com"]);

  await user.click(screen.getByLabelText("All the traffic"));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.hosts.staging).toBeNull());
});

it("keeps an empty list apart from no limit", async () => {
  const api = new FakeAdminApi();
  api.hosts = { staging: ["staging.example.com"] };
  const { user } = openPortal("workspaces/staging?tab=domains", api);
  await user.clear(await screen.findByRole("textbox", { name: "Domains" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.hosts.staging).toEqual([]));
  await user.click(screen.getByRole("link", { name: "Manage the workspaces" }));
  expect(await screen.findByRole("cell", { name: "None" })).toBeTruthy();
});

it("explains which route prevents a limit", async () => {
  const { api, user } = openPortal("workspaces/staging?tab=domains");
  const message = 'the workspace "default" may not serve api.example.com, which is reserved';
  api.fail("PUT /v1/workspaces/staging", 422, "The configuration is not valid.", [
    { entity: "route/orders", path: "hosts.0", message },
  ]);
  await user.click(await screen.findByRole("button", { name: "Save" }));
  const explanation = "The domain api.example.com is reserved: the workspace default may not serve it.";
  expect(await screen.findByText(new RegExp(explanation))).toBeTruthy();
});

it("tells the author of a route which hosts are allowed", async () => {
  const api = new FakeAdminApi();
  api.hosts = { default: ["shop.example.com"] };
  api.signInAs({ name: "carol", administrator: false, roles: { "*": "editor" } });
  openPortal("w/default/routes/+new", api);
  expect(await screen.findByText(/serves these domains: shop.example.com/)).toBeTruthy();
});

it("tells when a workspace may not have any route", async () => {
  const api = new FakeAdminApi();
  api.hosts = { default: [] };
  openPortal("w/default/routes/+new", api);
  expect(await screen.findByText(/it cannot have a route/)).toBeTruthy();
});
