import { cleanup, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

it("chooses the manager of a workspace, then removes them", async () => {
  const { api, user } = openPortal("workspaces/staging?tab=manager");
  const select = await screen.findByRole("combobox", { name: "Manager" });
  await user.selectOptions(select, "Alice Martin (alice)");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("The manager of staging is saved.")).toBeTruthy();
  const link = await screen.findByRole("link", { name: "Send an email to Alice Martin" });
  expect(link.getAttribute("href")).toBe("mailto:alice@example.com");
  expect(api.bodies).toContain('{"manager":"alice"}');

  await user.selectOptions(select, "Nobody");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await expect.poll(() => api.managers.staging).toBeNull();
  await expect.poll(() => screen.queryByRole("link", { name: /^Send an email/ })).toBeNull();
});

it("shows the managers to those who only read, and lets them write", async () => {
  const api = new FakeAdminApi();
  api.managers = { staging: "alice" };
  api.signInAs({ name: "carol", administrator: false, roles: { "*": "viewer" } });
  openPortal("workspaces", api);
  const staging = within(await screen.findByRole("row", { name: /^staging/ }));
  expect(staging.getByRole("link", { name: "Send an email to Alice Martin" })).toBeTruthy();
  expect(within(screen.getByRole("row", { name: /^default/ })).getByText("Nobody")).toBeTruthy();
  cleanup();

  openPortal("workspaces/staging?tab=manager", api);
  expect(await screen.findByRole("link", { name: "Send an email to Alice Martin" })).toBeTruthy();
  expect(screen.queryByRole("combobox", { name: "Manager" })).toBeNull();
  expect(api.requests).not.toContain("GET /v1/users?limit=1000");
});

it("does not offer to write to a manager without address", async () => {
  const api = new FakeAdminApi();
  api.managers = { staging: "bob" };
  openPortal("workspaces/staging?tab=manager", api);
  expect(await screen.findByText(/This user has no email address/)).toBeTruthy();
  expect(screen.getByText("bob", { selector: ".manager" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: /^Send an email/ })).toBeNull();
});

it("never lets an address add something to the message", async () => {
  const api = new FakeAdminApi();
  api.managers = { staging: "alice" };
  api.users = api.users.map((user) => ({ ...user, email: "a?bcc=eve@example.com" }));
  openPortal("workspaces/staging", api);
  const link = await screen.findByRole("link", { name: "Send an email to Alice Martin" });
  expect(link.getAttribute("href")).toBe("mailto:a%3Fbcc%3Deve@example.com");
});

it("says why the users cannot be listed", async () => {
  const api = new FakeAdminApi();
  api.fail("GET /v1/users?limit=1000", 500, "Not now.");
  openPortal("workspaces/staging?tab=manager", api);
  expect(await screen.findByText(/Not now/)).toBeTruthy();
});
