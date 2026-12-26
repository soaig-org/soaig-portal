import { screen, waitFor, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

it("chooses who receives the problems of the whole installation", async () => {
  const { api, user } = openPortal();
  await user.click(await screen.findByRole("link", { name: "Email alerts" }));
  await user.type(await screen.findByLabelText("Email addresses"), "ops@example.com, ops@example.com");
  expect(screen.getByRole<HTMLInputElement>("radio", { name: "Warnings too" }).checked).toBe(true);
  await user.click(screen.getByRole("radio", { name: "Critical problems" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("The alerts are saved.")).toBeTruthy();
  expect(api.alerts["/v1/alerts"]).toMatchObject({
    addresses: ["ops@example.com"],
    min_severity: "critical",
  });
  expect(screen.queryByText("No email leaves for now.")).toBeNull();
});

it("lets an editor choose who receives those of a workspace", async () => {
  const api = new FakeAdminApi();
  const path = "/v1/workspaces/staging/alerts";
  api.alerts[path] = { enabled: true, addresses: ["old@example.com"], min_severity: "info" };
  api.signInAs({ name: "alice", administrator: false, roles: { "*": "viewer", staging: "editor" } });
  const { user } = openPortal("workspaces/staging", api);
  await user.click(await screen.findByRole("link", { name: "Email alerts" }));
  await user.clear(await screen.findByLabelText("Email addresses"));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.alerts[path]?.addresses).toEqual([]));
  expect(api.alerts[path]?.min_severity).toBe("info");
});

it("offers nothing to a viewer", async () => {
  const api = new FakeAdminApi();
  api.signInAs({ name: "carol", administrator: false, roles: { "*": "viewer" } });
  openPortal("workspaces/staging", api);
  await screen.findByRole("link", { name: "Domains" });
  expect(screen.queryByRole("link", { name: "Email alerts" })).toBeNull();
});

it("says when no server sends the emails, and why an address is refused", async () => {
  const api = new FakeAdminApi();
  api.alerts["/v1/alerts"] = { enabled: false, addresses: [], min_severity: "warning" };
  api.fail("PUT /v1/alerts", 422, "The object is not valid.", [
    { path: "addresses[0]", message: "must be an email address" },
  ]);
  const { user } = openPortal("alerts", api);
  expect(await screen.findByText("No email leaves for now.")).toBeTruthy();
  await user.type(screen.getByLabelText("Email addresses"), "ops");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("must be an email address")).toBeTruthy();
});

it("shows why the alerts cannot be read", async () => {
  const api = new FakeAdminApi();
  api.fail("GET /v1/alerts", 403, "This needs an administrator.");
  openPortal("alerts", api);
  expect(await screen.findByText("This needs an administrator.")).toBeTruthy();
});

it("leads from the audit log to the alerts that changed", async () => {
  const api = new FakeAdminApi();
  const entry = { at: "2026-12-21T12:00:00Z", author: "bob", action: "update", kind: "alerts" } as const;
  api.auditLog = [
    { ...entry, id: 2, name: "alerts", workspace: "staging" },
    { ...entry, id: 1, name: "alerts" },
  ];
  openPortal("audit", api);
  const links = await screen.findAllByRole("link", { name: "alerts/alerts" });
  expect(links.map((link) => link.getAttribute("href"))).toEqual([
    "/portal/workspaces/staging?tab=alerts",
    "/portal/alerts",
  ]);
});

it("asks before the changes are lost, and not once they are saved", async () => {
  const { user } = openPortal("alerts");
  const fleet = () => user.click(screen.getByRole("link", { name: "Fleet" }));
  await user.type(await screen.findByLabelText("Email addresses"), "ops@example.com");
  await fleet();
  const dialog = within(await screen.findByRole("dialog", { name: "Leave without saving?" }));
  await user.click(dialog.getByRole("button", { name: "Keep editing" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("The alerts are saved.");
  await fleet();
  expect(location.pathname).toBe("/portal/");
});
