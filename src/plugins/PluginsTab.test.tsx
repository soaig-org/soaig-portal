import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

const ROUTE = "w/default/routes/orders?tab=plugins";

function withPlugins() {
  const api = new FakeAdminApi();
  api.objects.plugins.push(stored("everywhere", { plugin: "waf", config: {} }));
  api.objects.plugins.push(stored("ping", { plugin: "ping", route: "orders", config: {} }));
  return api;
}

const names = async () => {
  await screen.findByRole("table");
  return screen.getAllByRole("rowheader").map((cell) => within(cell).getByRole("link").textContent);
};
const priorityOf = (api: FakeAdminApi, plugin: string) =>
  api.objects.plugins.find(({ name }) => name === plugin)?.priority;

describe("PluginsTab", () => {
  it("adds a plugin without leaving the route", async () => {
    const { api, user } = openPortal(ROUTE);
    await user.click(await screen.findByRole("link", { name: "Add a plugin" }));
    await user.click(await screen.findByRole("button", { name: /^waf/ }));
    expect(screen.queryByRole("combobox", { name: /Route/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Create" }));
    expect(await screen.findByRole("link", { name: "orders-waf" })).toBeTruthy();
    expect(location.search).toBe("?tab=plugins");
    expect(api.objects.plugins.at(-1)).toMatchObject({ name: "orders-waf", plugin: "waf", route: "orders" });
  });

  it("only offers the plugins that can be limited to this object", async () => {
    openPortal("w/default/consumers/mobile-app?tab=plugins&plugin=%2Bnew");
    expect(await screen.findByRole("button", { name: /^waf/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^ping/ })).toBeNull();
  });

  it("changes a plugin, then goes back to the list", async () => {
    const { api, user } = openPortal(ROUTE);
    await user.click(await screen.findByRole("link", { name: "orders-quota" }));
    await user.click(await screen.findByRole("checkbox", { name: "Enabled" }));
    const save = screen.getAllByRole("button", { name: "Save" }).at(-1) as HTMLElement;
    await user.type(screen.getByLabelText("Limit"), "5");
    await user.click(save);
    expect(await screen.findByText(/orders-quota is saved/)).toBeTruthy();
    expect(api.objects.plugins).toMatchObject([{ enabled: false, route: "orders" }]);
    await user.click(screen.getByRole("link", { name: "All the plugins" }));
    expect(await names()).toEqual(["orders-quota"]);
  });

  it("deletes a plugin", async () => {
    const { api, user } = openPortal(ROUTE);
    const open = async () => user.click(await screen.findByRole("button", { name: "Delete orders-quota" }));
    await open();
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    await open();
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("No plugin here yet, and none that applies from elsewhere.")).toBeTruthy();
    expect(api.objects.plugins).toEqual([]);
  });

  it("changes the order with the arrows, and back", async () => {
    const { api, user } = openPortal(ROUTE, withPlugins());
    expect(await names()).toEqual(["orders-quota", "everywhere", "ping"]);
    const up = screen.getByRole("button", { name: "Move orders-quota up" });
    expect(up.getAttribute("aria-disabled")).toBe("true");
    await user.click(up);
    expect(priorityOf(api, "orders-quota")).toBeUndefined();

    await user.click(screen.getByRole("button", { name: "Move orders-quota down" }));
    await waitFor(async () => expect(await names()).toEqual(["everywhere", "orders-quota", "ping"]));
    expect(priorityOf(api, "orders-quota")).toBe(435);
    await user.click(screen.getByRole("button", { name: "Move orders-quota up" }));
    await waitFor(() => expect(priorityOf(api, "orders-quota")).toBeUndefined());

    await user.click(await screen.findByRole("button", { name: "Move ping up" }));
    await user.click(await screen.findByRole("button", { name: "Put ping back in its usual place" }));
    await waitFor(() => expect(priorityOf(api, "ping")).toBeUndefined());
  });

  it("changes the order with the mouse", async () => {
    const { api } = openPortal(ROUTE, withPlugins());
    await names();
    const row = (name: string) => screen.getByRole("link", { name }).closest("tr") as HTMLElement;
    const dataTransfer = { setData: () => {} };
    fireEvent.dragStart(row("ping"), { dataTransfer });
    // A drop is only possible where dragOver is cancelled.
    expect(fireEvent.dragOver(row("ping"))).toBe(true);
    expect(fireEvent.dragOver(row("orders-quota"))).toBe(false);
    fireEvent.drop(row("orders-quota"));
    fireEvent.dragEnd(row("ping"));
    await waitFor(async () => expect(await names()).toEqual(["ping", "orders-quota", "everywhere"]));
    expect(priorityOf(api, "ping")).toBe(910);
    fireEvent.drop(row("everywhere"));
    expect(priorityOf(api, "ping")).toBe(910);
  });

  it("leads to the place where an inherited plugin is set", async () => {
    const api = withPlugins();
    api.objects.plugins.push(stored("of-service", { plugin: "waf", service: "orders", config: {} }));
    const { user } = openPortal(ROUTE, api);
    const row = within(await screen.findByRole("row", { name: /^everywhere/ }));
    expect(row.getByText("Replaced by of-service")).toBeTruthy();
    expect(row.queryByRole("button")).toBeNull();
    expect(row.getByRole("switch").matches(":disabled")).toBe(true);
    expect(screen.getByText("Inherited: Service orders")).toBeTruthy();
    expect(screen.getByRole("link", { name: "of-service" }).getAttribute("href")).toBe(
      "/portal/w/default/services/orders?tab=plugins&plugin=of-service",
    );
    await user.click(row.getByRole("link", { name: "everywhere" }));
    expect(await screen.findByRole("heading", { name: "everywhere" })).toBeTruthy();
    expect(location.pathname).toBe("/portal/workspaces/default");
    expect(screen.queryByRole("combobox", { name: /Service/ })).toBeNull();
  });

  it("does not order the plugins of a consumer", async () => {
    const api = withPlugins();
    api.objects.plugins.push(
      stored("app-waf", { plugin: "waf", consumer: "mobile-app", route: "orders", config: {} }),
    );
    openPortal("w/default/consumers/mobile-app?tab=plugins", api);
    expect(await names()).toEqual(["app-waf", "everywhere"]);
    expect(screen.getByText("Route orders")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Move/ })).toBeNull();
  });

  it("warns about what runs before the authentication", async () => {
    const api = new FakeAdminApi();
    api.objects.plugins = [
      stored("key", { plugin: "key-auth", config: {} }),
      stored("quota", { plugin: "rate-limiting", priority: 1100, config: {} }),
    ];
    openPortal("workspaces/default", api);
    expect(await screen.findByText("Before the authentication: rate-limiting")).toBeTruthy();
  });

  it("shows the plugins to a viewer, without any change", async () => {
    const api = withPlugins();
    api.signInAs({ name: "carol", administrator: false, roles: { default: "viewer" } });
    openPortal(ROUTE, api);
    expect(await names()).toEqual(["orders-quota", "everywhere", "ping"]);
    expect(screen.queryByRole("link", { name: "Add a plugin" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^(Move|Delete)/ })).toBeNull();
  });

  it("says what went wrong", async () => {
    const api = new FakeAdminApi();
    openPortal(`${ROUTE}&plugin=unknown`, api);
    expect(await screen.findByText("This object does not exist.")).toBeTruthy();
    api.fail("GET /v1/workspaces/default/plugins?limit=1000", 500, "Not now.");
    openPortal(ROUTE, api);
    expect(await screen.findByText("Not now.")).toBeTruthy();
  });
});
