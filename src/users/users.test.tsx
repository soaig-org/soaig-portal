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
  await user.selectOptions(screen.getByLabelText("Every workspace"), "–");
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

it("makes someone an administrator, and keeps their password", async () => {
  const { api, user } = openPortal("users/alice");
  await user.click(await screen.findByLabelText("Administrator"));
  expect(screen.queryByLabelText("Every workspace")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("alice is saved.")).toBeTruthy();
  expect(JSON.parse(api.bodies[0] ?? "")).toEqual({
    first_name: "Alice",
    last_name: "Martin",
    email: "alice@example.com",
    administrator: true,
    roles: { "*": "viewer", staging: "editor" },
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
  const { user } = openPortal("users/bob", api);
  await user.click(await screen.findByLabelText("Administrator"));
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
  expect(await screen.findByText(/Its rights are those of its groups/)).toBeTruthy();
  expect(screen.getByText("Alice Martin, alice@example.com")).toBeTruthy();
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
