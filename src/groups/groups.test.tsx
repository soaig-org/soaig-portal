import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

function apiWithProvider() {
  const api = new FakeAdminApi();
  api.provider = "Company";
  return api;
}

it("lists the groups next to the users, with an identity provider", async () => {
  openPortal("users", apiWithProvider());
  expect(await screen.findByRole("heading", { name: "Groups of Company" })).toBeTruthy();
  const link = await screen.findByRole("link", { name: "/team/admin" });
  expect(link.getAttribute("href")).toBe("/portal/groups/%2Fteam%2Fadmin");
});

it("does not speak of groups without one", async () => {
  openPortal("users");
  await screen.findByRole("link", { name: "alice" });
  expect(screen.queryByRole("link", { name: "New group" })).toBeNull();
});

it("changes the rights of a group", async () => {
  const { api, user } = openPortal("groups/%2Fteam%2Fadmin", apiWithProvider());
  await user.click(await screen.findByLabelText("Administrator"));
  await user.selectOptions(screen.getByLabelText("Every workspace"), "Viewer");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("/team/admin is saved.");
  expect(api.groups).toMatchObject([{ administrator: false, roles: { "*": "viewer" } }]);
});

it("gives rights to a new group, without replacing another one", async () => {
  const { api, user } = openPortal("groups/+new", apiWithProvider());
  const name = await screen.findByLabelText("Name");
  await user.type(name, "/team/admin");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("This group already has rights.")).toBeTruthy();
  await user.type(name, "s");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("/team/admins is saved.");
  expect(api.groups.map((group) => group.name)).toEqual(["/team/admin", "/team/admins"]);
});

it("removes the rights of a group", async () => {
  const { user } = openPortal("groups/%2Fteam%2Fadmin", apiWithProvider());
  await user.click(await screen.findByRole("button", { name: "Delete" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
  await screen.findByRole("heading", { name: "Groups of Company" });
  expect(screen.queryByRole("link", { name: "/team/admin" })).toBeNull();
});

it("says that a group has no rights", async () => {
  openPortal("groups/other", apiWithProvider());
  expect(await screen.findByText("This group has no rights.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
});
