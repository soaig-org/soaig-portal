import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

const PAGE = "w/default/plugins";

function shop() {
  const api = new FakeAdminApi();
  api.objects.routes = [
    stored("catalog", { service: "catalog" }),
    stored("orders", { service: "orders", paths: ["/orders"] }),
  ];
  api.objects.plugins = [
    stored("firewall", { plugin: "waf" }),
    stored("orders-quota", { plugin: "rate-limiting", route: "orders" }),
    stored("partner-quota", { plugin: "rate-limiting", consumer: "partner" }),
  ];
  return api;
}

const path = async () =>
  within((await screen.findByText("Path of a request")).closest("section") as HTMLElement);
const steps = async () =>
  (await path()).queryAllByRole("link").map((link) => link.getAttribute("aria-label"));

describe("PluginPath", () => {
  it("starts with a route that has its own plugin", async () => {
    openPortal(PAGE, shop());
    expect(await steps()).toEqual([
      "rate-limiting: orders-quota",
      "waf: firewall",
      "rate-limiting: orders-quota",
    ]);
  });

  it("shows another route", async () => {
    const { user } = openPortal(PAGE, shop());
    await user.selectOptions((await path()).getByLabelText("Route"), "catalog");
    expect(await steps()).toEqual(["waf: firewall"]);
  });

  it("tells what the settings of a consumer replace", async () => {
    const { user } = openPortal(PAGE, shop());
    await user.selectOptions((await path()).getByLabelText("Consumer"), "partner");
    expect((await steps()).slice(0, 2)).toEqual([
      "rate-limiting: partner-quota",
      "rate-limiting: orders-quota, replaced by partner-quota, which is more specific",
    ]);
  });

  it("opens the settings of a step", async () => {
    const { user } = openPortal(PAGE, shop());
    await user.click((await path()).getByRole("link", { name: "waf: firewall" }));
    expect(location.pathname).toBe("/portal/w/default/plugins/firewall");
  });

  it.each(["routes", "services"] as const)("warns that one of the %s is off", async (kind) => {
    const api = shop();
    api.objects[kind] = api.objects[kind].map((object) => ({ ...object, enabled: false }));
    openPortal(PAGE, api);
    expect(await screen.findByText(/its requests get a 503 answer/)).toBeTruthy();
  });

  it("draws nothing without a route", async () => {
    const api = shop();
    api.objects.routes = [];
    openPortal(PAGE, api);
    expect(await screen.findByRole("rowheader", { name: "On a route 1" })).toBeTruthy();
    expect(screen.queryByText("Path of a request")).toBeNull();
  });

  it("says why the path is missing", async () => {
    const api = shop();
    api.fail("GET /v1/workspaces/default/routes?limit=1000", 500, "The database does not answer.");
    openPortal(PAGE, api);
    expect(await screen.findByText("The database does not answer.")).toBeTruthy();
  });
});
