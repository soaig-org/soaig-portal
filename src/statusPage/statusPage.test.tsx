import { screen, waitFor, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

const TAB = "workspaces/default?tab=status-page";
const published = {
  enabled: true,
  path: "/status/secret",
  title: "Shop",
  time_zone: "Mars/Olympus",
  services: [
    { service: "deleted-since", name: "Old" },
    { service: "orders", name: "Orders" },
  ],
};

it("publishes the chosen services under their public name", async () => {
  const { api, user } = openPortal("workspaces/default");
  await user.click(await screen.findByRole("link", { name: "Status page" }));
  await user.type(await screen.findByLabelText(/^Title/), "Shop");
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Publish" }).disabled).toBe(true);
  await user.click(screen.getByRole("checkbox", { name: "orders" }));
  const name = screen.getByLabelText("Public name of orders");
  await user.clear(name);
  await user.type(name, "Your orders");
  await user.selectOptions(screen.getByLabelText("Time zone"), "Europe/Paris");
  await user.click(screen.getByRole("button", { name: "Publish" }));

  const link = await screen.findByRole("link", { name: `${location.origin}/status/secret` });
  expect(link.getAttribute("href")).toBe(`${location.origin}/status/secret`);
  expect(screen.getByText("The status page is published.")).toBeTruthy();
  expect(api.statusPage).toMatchObject({
    title: "Shop",
    time_zone: "Europe/Paris",
    services: [{ service: "orders", name: "Your orders" }],
  });
});

it("changes a page, without the services that were deleted since", async () => {
  const api = new FakeAdminApi();
  api.objects.services.push(stored("carts", {}));
  api.statusPage = published;
  const { user } = openPortal(TAB, api);
  await user.click(await screen.findByRole("checkbox", { name: "carts" }));
  await user.click(screen.getByRole("checkbox", { name: "orders" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.statusPage?.services).toEqual([{ service: "carts", name: "carts" }]));
  expect(api.statusPage?.time_zone).toBe("Mars/Olympus");
});

it("deletes the page after a confirmation", async () => {
  const api = new FakeAdminApi();
  api.statusPage = published;
  const { user } = openPortal(TAB, api);
  await user.click(await screen.findByRole("button", { name: "Delete the page" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Delete the page" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
  expect(await screen.findByRole("button", { name: "Publish" })).toBeTruthy();
  expect(api.statusPage).toBeUndefined();
});

it("says when the page does not answer, and when there is nothing to show", async () => {
  const api = new FakeAdminApi();
  api.statusPage = { ...published, enabled: false };
  api.objects.services = [];
  openPortal(TAB, api);
  expect(await screen.findByText("The page does not answer for now.")).toBeTruthy();
  expect(screen.getByText("This workspace has no service yet.")).toBeTruthy();
});

it("shows what failed", async () => {
  const api = new FakeAdminApi();
  api.fail("GET /v1/workspaces/default/status-page", 500, "Not now.");
  openPortal(TAB, api);
  expect(await screen.findByText("Not now.")).toBeTruthy();
});

it("explains why the page is refused", async () => {
  const api = new FakeAdminApi();
  api.statusPage = published;
  api.fail("PUT /v1/workspaces/default/status-page", 422, "The object is not valid.");
  const { user } = openPortal(TAB, api);
  await user.click(await screen.findByRole("button", { name: "Save" }));
  expect(await screen.findByText("The object is not valid.")).toBeTruthy();
});

it("is only for the administrators", async () => {
  const api = new FakeAdminApi();
  api.signInAs({ name: "alice", administrator: false, roles: { "*": "editor" } });
  openPortal("workspaces/default", api);
  await screen.findByRole("link", { name: "Email alerts" });
  expect(screen.queryByRole("link", { name: "Status page" })).toBeNull();
});

it("leads from the audit log to the page that changed", async () => {
  const api = new FakeAdminApi();
  api.auditLog = [
    {
      id: 1,
      at: "2026-12-21T12:00:00Z",
      author: "bob",
      action: "create",
      workspace: "default",
      kind: "status_page",
      name: "status-page",
    },
  ];
  openPortal("audit", api);
  const link = await screen.findByRole("link", { name: "status_page/status-page" });
  expect(link.getAttribute("href")).toBe("/portal/workspaces/default?tab=status-page");
});
