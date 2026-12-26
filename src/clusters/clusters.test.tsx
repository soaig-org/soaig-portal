import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { gateway } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

it("lists the clusters, and those that wait for a workspace", async () => {
  openPortal("clusters");
  const row = async (name: string) =>
    within((await screen.findByRole("link", { name })).closest("tr") as HTMLElement);
  expect((await row("payments")).getByText("staging")).toBeTruthy();
  expect((await row("unknown")).getByText("No workspace: it serves nothing")).toBeTruthy();
});

it("counts the gateways to upgrade in each cluster", async () => {
  const api = new FakeAdminApi();
  api.gateways = [
    gateway({ name: "payments.1", cluster: "payments", upgrade_needed: true }),
    gateway({ name: "payments.2", cluster: "payments" }),
    gateway({ name: "alone", upgrade_needed: true }),
  ];
  openPortal("clusters", api);
  const row = (await screen.findByRole("link", { name: "payments" })).closest("tr") as HTMLElement;
  expect(await within(row).findByText("To upgrade: 1")).toBeTruthy();
  expect(screen.getAllByText(/To upgrade/)).toHaveLength(1);
});

it("explains where the clusters come from", async () => {
  const api = new FakeAdminApi();
  api.clusters = [];
  openPortal("clusters", api);
  expect(await screen.findByText("No cluster yet")).toBeTruthy();
});

it("gives other workspaces to a cluster", async () => {
  const { api, user } = openPortal("clusters/payments");
  await user.click(await screen.findByRole("checkbox", { name: "default" }));
  await user.click(screen.getByRole("checkbox", { name: "staging" }));
  await user.click(screen.getByRole("button", { name: "Remove pay:gateway" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText(/payments is saved/);
  expect(api.bodies).toEqual(['{"workspaces":["default"],"service_accounts":[]}']);
});

it("declares a cluster, without replacing another one", async () => {
  const { api, user } = openPortal("clusters/+new");
  const name = await screen.findByLabelText("Name");
  await user.type(name, "payments");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("This cluster already exists.")).toBeTruthy();
  expect(api.bodies).toEqual([]);
  await user.clear(name);
  await user.type(name, "shop");
  await user.type(screen.getByLabelText("Kubernetes service accounts"), "shop:gateway,");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("heading", { name: "shop" })).toBeTruthy();
  expect(api.bodies).toEqual(['{"workspaces":[],"service_accounts":["shop:gateway"]}']);
});

it("deletes a cluster, or says why it cannot", async () => {
  const { api, user } = openPortal("clusters/payments");
  api.fail("DELETE /v1/clusters/payments", 409, "Its gateways still run.");
  await user.click(await screen.findByRole("button", { name: "Delete" }));
  const confirm = within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" });
  await user.click(confirm);
  expect(await screen.findByText("Its gateways still run.")).toBeTruthy();
  await user.click(confirm);
  expect(await screen.findByRole("link", { name: "unknown" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "payments" })).toBeNull();
});

it("only shows the workspaces to someone who is not an administrator", async () => {
  const api = new FakeAdminApi();
  api.signInAs({ name: "alice", administrator: false, roles: { "*": "editor" } });
  openPortal("clusters/payments", api);
  const list = within(await screen.findByRole("list", { name: "Workspaces" }));
  expect(list.getByRole("link", { name: "staging" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
});
