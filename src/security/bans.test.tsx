import { act, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Ban, StoredObject } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";
import { bansOf, idleBans } from "./security";

const ban = (fields: Partial<Ban> = {}): Ban => ({
  workspace: "default",
  address: "203.0.113.7",
  route: "orders",
  attacks: 12,
  bans: 1,
  banned_at: "2026-12-21T11:00:00Z",
  expires_at: "2026-12-21T12:00:00Z",
  ...fields,
});

const waf = (fields: Partial<StoredObject> = {}) =>
  stored("firewall", { plugin: "waf", config: { mode: "block" }, ...fields });
const banning = (fields: Partial<StoredObject> = {}) =>
  stored("ban", { plugin: "ban", config: {}, ...fields });
const counting = (fields: Partial<StoredObject> = {}) => banning({ config: { refusals: 1000 }, ...fields });
const limit = (fields: Partial<StoredObject> = {}) =>
  stored("connections", { plugin: "connection-limiting", config: {}, ...fields });

function banned(...bans: Ban[]) {
  const api = new FakeAdminApi();
  api.workspaces = ["default"];
  api.objects.plugins = [waf(), banning()];
  api.bans = bans;
  return api;
}

describe("bansOf", () => {
  it("starts with the latest", () => {
    const bans = [
      ban(),
      ban({ address: "::1", banned_at: "2026-12-21T11:30:00Z" }),
      ban({ workspace: "shop" }),
    ];
    expect(bansOf(bans, "default").map(({ address }) => address)).toEqual(["::1", "203.0.113.7"]);
    expect(bansOf(bans)).toHaveLength(3);
  });
});

describe("idleBans", () => {
  it.each<[string, StoredObject[], number]>([
    ["alone", [banning()], 1],
    ["off", [banning({ enabled: false })], 0],
    ["with waf everywhere", [banning({ route: "orders" }), waf()], 0],
    ["with waf on a route", [banning(), waf({ route: "orders" })], 0],
    ["with waf on another route", [banning({ route: "carts" }), waf({ route: "orders" })], 1],
    ["with waf on another service", [banning({ service: "a" }), waf({ service: "b" })], 1],
    ["with waf in another workspace", [banning(), waf({ workspace: "shop" })], 1],
    ["with waf that only detects", [banning(), waf({ config: { mode: "detect" } })], 1],
    ["with waf without settings", [banning(), waf({ config: undefined })], 1],
    ["with a limit that it counts", [counting(), limit()], 0],
    ["with the limit of another route", [counting({ route: "carts" }), limit({ route: "orders" })], 1],
    ["with a limit by route", [counting(), limit({ config: { by: "route" } })], 1],
    ["with a limit that it does not count", [banning(), limit()], 1],
    ["with a limit, without settings", [banning({ config: undefined }), limit()], 1],
    ["with waf turned off", [banning(), waf({ enabled: false })], 1],
  ])("finds the plugin %s", (_, plugins, count) => {
    expect(idleBans(plugins)).toHaveLength(count);
  });
});

describe("the page of the banned addresses", () => {
  it("tells the country of an address, when it is known", async () => {
    openPortal("bans", banned(ban({ country: "BR" }), ban({ address: "203.0.113.8" })));
    const table = within(await screen.findByRole("table", { name: "Banned addresses" }));
    expect(table.getByRole("row", { name: /203\.0\.113\.7 Brazil/ })).toBeTruthy();
    expect(table.getByRole("row", { name: /203\.0\.113\.8 –/ })).toBeTruthy();
  });

  it("lists them, and lifts a ban", async () => {
    const api = banned(
      ban({ bans: 3, abuse_score: 92 }),
      ban({ address: "2001:db8:1:2::/64", attacks: 0, refusals: 1000 }),
    );
    api.findings.counts = [
      {
        workspace: "default",
        route: "orders",
        at: "2026-12-21T12:00:00Z",
        finding: "banned",
        refused: true,
        requests: 1500,
      },
    ];
    const { user } = openPortal("bans", api);
    const table = within(await screen.findByRole("table", { name: "Banned addresses" }));
    expect(table.getByText("Ban number 3")).toBeTruthy();
    expect(table.getByText("Attacks: 12")).toBeTruthy();
    expect(table.getByText("Requests over a limit: 1,000")).toBeTruthy();
    expect(table.getByText("92")).toBeTruthy();
    expect(table.getByText("–")).toBeTruthy();
    expect(await screen.findByText(/because of a ban: 1,500\./)).toBeTruthy();

    const lift = () => table.getByRole("button", { name: "Lift the ban of 2001:db8:1:2::/64" });
    const path = "DELETE /v1/workspaces/default/bans/2001%3Adb8%3A1%3A2%3A%3A%2F64";
    api.fail(path, 403, "Refused.");
    await user.click(lift());
    expect(await screen.findByText("Refused.")).toBeTruthy();
    await user.click(lift());
    expect(await screen.findByText(/The ban of 2001:db8:1:2::\/64 is lifted/)).toBeTruthy();
    expect(api.requests).toContain(path);
    await vi.waitFor(() => expect(table.queryByText("2001:db8:1:2::/64")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  });

  it("follows the gateways, for one workspace", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const api = banned(ban());
    api.workspaces = ["default", "staging"];
    const { user } = openPortal("bans", api);
    await screen.findByText("203.0.113.7");
    const main = within(screen.getByRole("main"));
    await user.selectOptions(main.getByLabelText("Workspace"), "default");
    expect(location.search).toBe("?workspace=default");
    expect(main.queryByRole("columnheader", { name: "Workspace" })).toBeNull();
    expect(main.queryByText("AbuseIPDB score")).toBeNull();
    api.bans.push(ban({ address: "203.0.113.8" }));
    act(() => void vi.advanceTimersByTime(10_000));
    expect(await screen.findByText("203.0.113.8")).toBeTruthy();
  });

  it("only offers to lift a ban to those who may edit", async () => {
    const api = banned(ban());
    api.signInAs({ name: "ada", administrator: false, roles: { default: "viewer" } });
    openPortal("bans", api);
    await screen.findByText("203.0.113.7");
    expect(screen.queryByRole("button", { name: /^Lift/ })).toBeNull();
  });

  it("says that nobody is banned", async () => {
    openPortal("bans", banned());
    expect(await screen.findByText("No address is banned")).toBeTruthy();
    expect(screen.queryByText("These plugins ban nobody")).toBeNull();
  });

  it("does not warn about a plugin that counts the requests over a limit", async () => {
    const api = banned();
    api.objects.plugins = [counting(), limit()];
    openPortal("bans", api);
    expect(await screen.findByText("No address is banned")).toBeTruthy();
    expect(screen.queryByText("These plugins ban nobody")).toBeNull();
  });

  it("proposes the plugin when no route has it", async () => {
    const { user } = openPortal("bans");
    await user.click(await screen.findByRole("link", { name: "Turn on the plugin ban" }));
    expect(location.href).toMatch(/w\/default\/plugins\/\+new\?plugin=ban$/);
  });

  it("says what failed", async () => {
    const api = banned();
    api.fail("GET /v1/bans", 500, "The control plane hit an unexpected error.");
    openPortal("bans", api);
    expect(await screen.findByText("The control plane hit an unexpected error.")).toBeTruthy();
  });
});

describe("the page Security", () => {
  it("counts the banned addresses, apart from the attacks", async () => {
    const api = banned(ban());
    const count = { workspace: "default", route: "orders", at: "2026-12-21T12:00:00Z", refused: true };
    api.findings.counts = [
      { ...count, finding: "attack", requests: 12 },
      { ...count, finding: "banned", requests: 1500 },
    ];
    const { user } = openPortal("security", api);
    const figure = await screen.findByText("Suspicious requests in 24 hours");
    expect(figure.nextElementSibling?.textContent).toBe("12");
    expect(screen.getByText("Banned addresses", { selector: "dt" }).nextElementSibling?.textContent).toBe(
      "1",
    );
    await user.click(screen.getByRole("link", { name: "Banned addresses" }));
    expect(await screen.findByRole("table", { name: "Banned addresses" })).toBeTruthy();
  });

  it("warns about a plugin that cannot ban", async () => {
    const api = banned();
    api.objects.plugins = [banning()];
    openPortal("security", api);
    const notice = within(await screen.findByRole("alert"));
    expect(notice.getByText("These plugins ban nobody")).toBeTruthy();
    expect(notice.getByRole("link", { name: "default/ban" }).getAttribute("href")).toMatch(/plugins\/ban$/);
  });
});
