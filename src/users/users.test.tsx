import { screen, waitFor, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

it("lists the users with their rights", async () => {
  openPortal("users");
  const row = within((await screen.findByRole("link", { name: "alice" })).closest("tr") as HTMLElement);
  expect(row.getByText("every workspace: viewer, staging: editor")).toBeTruthy();
  expect(row.getByText("Alice Martin")).toBeTruthy();
  expect(row.getByText("alice@example.com")).toBeTruthy();
  expect(row.getByText("Never")).toBeTruthy();
  expect(screen.getByText("Administrator")).toBeTruthy();
});

it("invites to create the first user", async () => {
  const api = new FakeAdminApi();
  api.users = [];
  openPortal("users", api);
  expect(await screen.findByText("No users yet")).toBeTruthy();
  expect(screen.getByRole("link", { name: "New user" })).toBeTruthy();
});

it("creates a user with a role", async () => {
  const { api, user } = openPortal("users/+new");
  await user.type(await screen.findByLabelText("Username"), "carol");
  await user.type(screen.getByLabelText("First name"), "Carol");
  await user.type(screen.getByLabelText("Last name"), "Durand");
  await user.type(screen.getByLabelText("Email"), "carol@example.com");
  await user.type(screen.getByLabelText("Password"), "a long password");
  await user.selectOptions(await screen.findByLabelText("staging"), "Editor");
  await user.selectOptions(screen.getByLabelText("Every workspace"), "Viewer");
  await user.selectOptions(screen.getByLabelText("Every workspace"), "No access");
  await user.click(screen.getByRole("button", { name: "Create" }));
  expect(await screen.findByRole("link", { name: "carol" })).toBeTruthy();
  expect(api.users.at(-1)).toMatchObject({
    name: "carol",
    first_name: "Carol",
    last_name: "Durand",
    email: "carol@example.com",
    password: "a long password",
    administrator: false,
    roles: { staging: "editor" },
  });
});

it("makes someone an administrator, and leaves their profile alone", async () => {
  const { api, user } = openPortal("users/alice");
  await user.click(await screen.findByRole("link", { name: "Role" }));
  await user.click(await screen.findByLabelText("Administrator"));
  expect(screen.queryByLabelText("Every workspace")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("alice is saved.")).toBeTruthy();
  expect(JSON.parse(api.bodies[0] ?? "")).toEqual({
    administrator: true,
    roles: { "*": "viewer", staging: "editor" },
  });
});

it("shows the inherited role in each workspace, and replaces it by no access", async () => {
  const { api, user } = openPortal("users/alice?tab=role");
  const inDefault = await screen.findByLabelText("default");
  expect(within(inDefault).getByRole("option", { name: "Inherited: Viewer" })).toBeTruthy();
  await user.selectOptions(screen.getByLabelText("Every workspace"), "Editor");
  expect(within(inDefault).getByRole("option", { name: "Inherited: Editor" })).toBeTruthy();
  await user.selectOptions(inDefault, "No access");
  await user.selectOptions(screen.getByLabelText("staging"), "Inherited: Editor");
  await user.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("alice is saved.");
  expect(JSON.parse(api.bodies[0] ?? "").roles).toEqual({ "*": "editor", default: "none" });
});

it("keeps the only administrator", async () => {
  openPortal("users/bob?tab=role");
  expect(await screen.findByText(/This is the only administrator/)).toBeTruthy();
  expect(screen.getByLabelText("Member").closest("fieldset.fields")).toHaveProperty("disabled", true);
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
});

it("keeps the rights that changed while the profile was open", async () => {
  const { api, user } = openPortal("users/alice");
  await user.type(await screen.findByLabelText("Last name"), "e");
  api.users = api.users.map((other) => (other.name === "alice" ? { ...other, roles: {} } : other));
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("alice is saved.")).toBeTruthy();
  expect(JSON.parse(api.bodies[0] ?? "")).toEqual({
    first_name: "Alice",
    last_name: "Martine",
    email: "alice@example.com",
    administrator: false,
    roles: {},
  });
});

it("completes an account that has no name yet", async () => {
  const { api, user } = openPortal("users/bob");
  await user.type(await screen.findByLabelText("Last name"), "Petit");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("bob is saved.")).toBeTruthy();
  expect(api.users.at(-1)).toMatchObject({ name: "bob", last_name: "Petit", administrator: true });
});

it("applies at once a change of one's own rights", async () => {
  const api = new FakeAdminApi();
  api.signInAs({ name: "bob", administrator: true, roles: {} });
  api.users = api.users.map((user) => ({ ...user, administrator: true }));
  const { user } = openPortal("users/bob?tab=role", api);
  await user.click(await screen.findByLabelText("Member"));
  api.signInAs({ name: "bob", administrator: false, roles: {} });
  await user.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("bob is saved.");
  const navigation = within(screen.getByRole("navigation"));
  await waitFor(() => expect(navigation.queryByRole("link", { name: "Users" })).toBeNull());
});

it("only shows the rights of a user of the identity provider", async () => {
  const api = new FakeAdminApi();
  api.users = api.users.map((user) => ({ ...user, external: user.name === "alice" }));
  const { user } = openPortal("users", api);
  expect(await screen.findByText("external")).toBeTruthy();
  await user.click(screen.getByRole("link", { name: "alice" }));
  expect(await screen.findByText("Alice Martin, alice@example.com")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  await user.click(screen.getByRole("link", { name: "Role" }));
  expect(await screen.findByText(/These rights are those of their groups/)).toBeTruthy();
  expect(screen.getByLabelText("staging")).toHaveProperty("value", "editor");
  expect(screen.getByLabelText("Member").closest("fieldset.fields")).toHaveProperty("disabled", true);
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  expect(screen.getByRole("button", { name: "Delete" })).toBeTruthy();
});

it("deletes a user", async () => {
  const { user } = openPortal("users/alice");
  await user.click(await screen.findByRole("button", { name: "Delete" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
  expect(await screen.findByRole("link", { name: "bob" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "alice" })).toBeNull();
});
