import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Me } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

function openAs(rights: Partial<Me>, path: string) {
  const api = new FakeAdminApi();
  api.signInAs({ name: "alice", administrator: false, roles: {}, ...rights });
  return openPortal(path, api);
}

describe("account", () => {
  it("invites to replace the administrator token by users", async () => {
    openPortal("account");
    expect(await screen.findByText(/belongs to nobody/)).toBeTruthy();
    expect(screen.queryByLabelText("Current password")).toBeNull();
  });

  it("tells the rights and changes the password", async () => {
    const { api, user } = openAs(
      { roles: { "*": "viewer", staging: "editor" }, first_name: "Alice", email: "alice@example.com" },
      "account",
    );
    expect(await screen.findByText("Alice, alice@example.com")).toBeTruthy();
    expect(await screen.findByText("every workspace: viewer, staging: editor")).toBeTruthy();
    await user.type(screen.getByLabelText("Current password"), "the old password");
    await user.type(screen.getByLabelText("New password"), "the new password");
    await user.click(screen.getByRole("button", { name: "Change my password" }));
    expect(await screen.findByText(/Your password is changed/)).toBeTruthy();
    expect(api.bodies).toEqual(['{"current":"the old password","new":"the new password"}']);
  });

  it("leaves an account of the identity provider to it", async () => {
    openAs({ external: true, administrator: true }, "account");
    expect(await screen.findByText(/identity provider of your company/)).toBeTruthy();
    expect(screen.queryByLabelText("Current password")).toBeNull();
    expect(screen.queryByText("Personal tokens")).toBeNull();
  });

  it("shows why a password is refused", async () => {
    const { api, user } = openAs({}, "account");
    const problems = [{ path: "current", message: "is not your password" }];
    api.fail("PUT /v1/me/password", 422, "The object is not valid.", problems);
    await user.type(await screen.findByLabelText("Current password"), "wrong");
    await user.type(screen.getByLabelText("New password"), "the new password{Enter}");
    expect(await screen.findByText("is not your password")).toBeTruthy();
  });

  it("creates a token and shows it once", async () => {
    const { user } = openAs({}, "account");
    await user.type(await screen.findByLabelText("Name of the token"), "backup");
    expect((screen.getByRole("radio", { name: "3 months" }) as HTMLInputElement).checked).toBe(true);
    await user.click(screen.getByRole("radio", { name: "1 month" }));
    await user.click(screen.getByRole("button", { name: "Create a token" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Copy this token now" }));
    expect(dialog.getByText("soaig_token")).toBeTruthy();
    await user.click(dialog.getByRole("button", { name: "I have copied it" }));
    expect(screen.queryByText("soaig_token")).toBeNull();
    expect(screen.getByRole("rowheader", { name: "backup" })).toBeTruthy();
  });

  it("creates a token that only opens the monitoring, and tells where the agent goes", async () => {
    const { api, user } = openAs({}, "account");
    await user.type(await screen.findByLabelText("Name of the token"), "watcher");
    await user.click(screen.getByRole("radio", { name: "Monitoring only" }));
    await user.click(screen.getByRole("button", { name: "Create a token" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Copy this token now" }));
    expect(dialog.getByText(`${location.origin}/mcp`)).toBeTruthy();
    await user.click(dialog.getByRole("button", { name: "I have copied it" }));
    expect(api.tokens.at(-1)).toMatchObject({ name: "watcher", scope: "monitoring" });
    expect(within(screen.getByRole("row", { name: /watcher/ })).getByText("Monitoring only")).toBeTruthy();
    expect(within(screen.getByRole("row", { name: /^ci/ })).getByText("All your rights")).toBeTruthy();
  });

  it("deletes a token", async () => {
    const { user } = openAs({}, "account");
    await user.click(await screen.findByRole("button", { name: "Delete ci" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.queryByRole("rowheader", { name: "ci" })).toBeNull());
  });
});

describe("a viewer", () => {
  const roles = { "*": "viewer" } as const;

  it("reads an object without a way to change it", async () => {
    openAs({ roles }, "w/default/services/orders");
    const host = await screen.findByLabelText<HTMLInputElement>("Host");
    expect(host.closest("fieldset")?.disabled).toBe(true);
    expect(screen.getByText("You may read this workspace, not change it.")).toBeTruthy();
    for (const name of ["Save", "Delete"]) expect(screen.queryByRole("button", { name })).toBeNull();
    expect(screen.queryByRole("link", { name: "New route" })).toBeNull();
  });

  it("does not see what creates or administers", async () => {
    const { user } = openAs({ roles }, "w/default/services");
    await screen.findByRole("link", { name: "orders" });
    expect(screen.queryByRole("link", { name: "New service" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Users" })).toBeNull();
    await user.click(screen.getByRole("button", { name: /Go to/ }));
    await user.type(screen.getByRole("combobox", { name: /Search a page/ }), "new");
    expect(screen.getByText("Nothing matches “new”.")).toBeTruthy();
  });

  it("reads the declarative file", async () => {
    openAs({ roles }, "w/default/+configuration");
    const file = await screen.findByLabelText<HTMLTextAreaElement>("Declarative file");
    expect(file.readOnly).toBe(true);
    expect(screen.queryByRole("button", { name: "Review the changes" })).toBeNull();
  });
});

it("an editor of one workspace changes that one", async () => {
  openAs({ roles: { "*": "viewer", staging: "editor" } }, "w/staging/services");
  expect(await screen.findByRole("link", { name: "New service" })).toBeTruthy();
});
