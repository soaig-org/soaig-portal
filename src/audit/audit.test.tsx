import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import type { AuditEntry } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

const entry = (id: number, fields: Partial<AuditEntry>): AuditEntry => ({
  id,
  at: "2026-12-21T12:00:00Z",
  author: "bob",
  action: "update",
  workspace: "default",
  kind: "service",
  name: "orders",
  ...fields,
});

function apiWithLog() {
  const api = new FakeAdminApi();
  api.auditLog = [
    entry(4, { before: { host: "old.internal" }, after: { host: "new.internal" } }),
    entry(3, { action: "delete", kind: "route", name: "gone", before: { service: "orders" } }),
    entry(2, { action: "create", kind: "workspace", name: "staging", workspace: "staging" }),
    entry(1, { kind: "user", name: "alice", workspace: undefined, after: { password: "changed" } }),
  ];
  return api;
}

it("lists the changes, page after page", async () => {
  const { user } = openPortal("audit", apiWithLog());
  const link = await screen.findByRole("link", { name: "service/orders" });
  expect(link.getAttribute("href")).toBe("/portal/w/default/services/orders");
  expect(screen.getByText("route/gone").closest("a")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Show older changes" }));
  expect(await screen.findByRole("link", { name: "user/alice" })).toBeTruthy();
  expect(screen.getByText("workspace/staging").closest("a")).toBeNull();
  expect(screen.getByRole("link", { name: "service/orders" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Show older changes" })).toBeNull();
});

it("shows what a change did", async () => {
  const { user } = openPortal("audit", apiWithLog());
  await user.click(await screen.findByRole("button", { name: "Details of service/orders" }));
  const dialog = within(screen.getByRole("dialog", { name: "service/orders" }));
  expect(dialog.getByRole("row", { name: "host old.internal new.internal" })).toBeTruthy();
  await user.click(dialog.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("filters by its address, so that a link can be shared", async () => {
  const { api, user } = openPortal("audit?workspace=staging");
  expect(await screen.findByText("No change matches.")).toBeTruthy();
  expect(screen.getByLabelText<HTMLSelectElement>("Workspace", { selector: "main *" }).value).toBe("staging");
  await user.selectOptions(screen.getByLabelText("Kind"), "route");
  await user.type(screen.getByLabelText("Author"), "bob");
  await user.click(screen.getByRole("button", { name: "Apply the filter" }));
  expect(location.search).toBe("?workspace=staging&kind=route&author=bob");
  await screen.findByText("No change matches.");
  expect(api.requests).toContain("GET /v1/audit?workspace=staging&kind=route&author=bob");
});

it("filters the personal tokens", async () => {
  const { api, user } = openPortal("audit");
  await user.selectOptions(await screen.findByLabelText("Kind"), "token");
  await user.click(screen.getByRole("button", { name: "Apply the filter" }));
  await screen.findByText("No change matches.");
  expect(api.requests).toContain("GET /v1/audit?kind=token");
});

it("stays in one workspace for a user who cannot read all of them", async () => {
  const api = new FakeAdminApi();
  api.signInAs({ name: "carol", administrator: false, roles: { default: "viewer" } });
  openPortal("audit", api);
  await screen.findByText("No change matches.");
  expect(api.requests).toContain("GET /v1/audit?workspace=default");
  const select = screen.getByLabelText("Workspace", { selector: "main *" });
  expect(within(select).queryByRole("option", { name: "All of them" })).toBeNull();
});

it("asks for a workspace from someone kept out of another one", async () => {
  const api = new FakeAdminApi();
  api.signInAs({ name: "carol", administrator: false, roles: { "*": "viewer", staging: "none" } });
  openPortal("audit", api);
  await screen.findByText("No change matches.");
  expect(api.requests).toContain("GET /v1/audit?workspace=default");
  const select = screen.getByLabelText("Workspace", { selector: "main *" });
  expect(within(select).queryByRole("option", { name: "All of them" })).toBeNull();
});

it("explains a refusal", async () => {
  const api = new FakeAdminApi();
  api.fail("GET /v1/audit?", 403, "Not for you.");
  openPortal("audit", api);
  expect(await screen.findByText("Not for you.")).toBeTruthy();
});

it("opens from an object, with its history", async () => {
  const { api, user } = openPortal("w/default/services/orders", apiWithLog());
  await user.click(await screen.findByRole("link", { name: "History" }));
  await screen.findByRole("link", { name: "service/orders" });
  expect(api.requests).toContain("GET /v1/audit?workspace=default&kind=service&name=orders");
});
