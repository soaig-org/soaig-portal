import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { LiveRequest } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { gateway, liveRequest, stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

const WAIT = { timeout: 3000 };

const paths = () => screen.queryAllByRole("rowheader").map((row) => row.querySelector("code")?.textContent);

const readings = (api: FakeAdminApi) =>
  api.requests.filter((request) => request.includes("/traffic/requests"));

/** Opens the tab, and shows some requests. */
async function openLive(requests: LiveRequest[], api = new FakeAdminApi()) {
  api.live = requests;
  const portal = openPortal("?tab=requests", api);
  await screen.findByRole("table", { name: "Live requests" });
  return portal;
}

describe("LiveRequests", () => {
  it("is a tab of the page, that keeps the cluster", async () => {
    const api = new FakeAdminApi();
    api.gateways = [gateway({ cluster: "payments" })];
    const { user } = openPortal("?cluster=payments", api);
    await user.click(await screen.findByRole("link", { name: "Live requests" }));
    expect(location.search).toBe("?cluster=payments&tab=requests");
    expect(await screen.findByText("Waiting for requests")).toBeTruthy();
    expect(screen.queryByRole("table", { name: "Gateways" })).toBeNull();
    expect(readings(api)[0]).toBe("GET /v1/traffic/requests?cluster=payments");
    await user.selectOptions(screen.getByRole("combobox", { name: "Cluster" }), "");
    expect(location.search).toBe("?tab=requests");
  });

  it("adds the next requests above, and tells how many are missing", async () => {
    const api = new FakeAdminApi();
    api.skipped = 2;
    await openLive([liveRequest({ path: "/1" }), liveRequest({ path: "/2" })], api);
    expect(paths()).toEqual(["GET /2", "GET /1"]);
    api.live = [liveRequest({ path: "/3" })];
    await waitFor(() => expect(paths()).toEqual(["GET /3", "GET /2", "GET /1"]), WAIT);
    expect(screen.getByText(/^Requests not shown: 4\./)).toBeTruthy();
    expect(readings(api)).toEqual(["GET /v1/traffic/requests?", "GET /v1/traffic/requests?after=5"]);
  });

  it("stops with a pause, and starts again from now", async () => {
    const { api, user } = await openLive([liveRequest({ path: "/1" })]);
    await user.click(screen.getByRole("button", { name: "Pause" }));
    const count = readings(api).length;
    api.live = [liveRequest({ path: "/2" })];
    await act(() => new Promise((resolve) => setTimeout(resolve, 1200)));
    expect(readings(api)).toHaveLength(count);
    expect(paths()).toEqual(["GET /1"]);

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByText("Paused")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Play" }));
    await waitFor(() => expect(paths()).toEqual(["GET /2"]), WAIT);
    expect(readings(api)[count]).toBe("GET /v1/traffic/requests?");
  });

  it("filters by workspace, service and route, also what is already there", async () => {
    const api = new FakeAdminApi();
    api.objectsOf.default = {
      services: [stored("orders"), stored("returns")],
      routes: [stored("orders", { service: "orders" }), stored("returns", { service: "returns" })],
    };
    const { user } = await openLive(
      [
        liveRequest({ path: "/orders" }),
        liveRequest({ path: "/returns", service: "returns", route: "returns" }),
        liveRequest({ path: "/other", workspace: "staging" }),
      ],
      api,
    );
    const choose = (list: string, name: string) =>
      user.selectOptions(within(screen.getByRole("main")).getByRole("combobox", { name: list }), name);
    const service = screen.getByRole("combobox", { name: "Service" }) as HTMLSelectElement;
    expect(service.disabled).toBe(true);
    await choose("Workspace", "default");
    expect(paths()).toEqual(["GET /returns", "GET /orders"]);
    await waitFor(() => expect(service.disabled).toBe(false));
    await choose("Route", "orders");
    expect(paths()).toEqual(["GET /orders"]);
    expect(readings(api).at(-1)).toBe("GET /v1/traffic/requests?workspace=default&route=orders");
    await choose("Service", "returns");
    expect(paths()).toEqual(["GET /returns"]);
    const routes = within(screen.getByRole("combobox", { name: "Route" })).getAllByRole("option");
    expect(routes.map(({ textContent }) => textContent)).toEqual(["Every route", "returns"]);
    await choose("Route", "returns");
    expect(readings(api).at(-1)).toBe(
      "GET /v1/traffic/requests?workspace=default&service=returns&route=returns",
    );
    await choose("Route", "");
    await choose("Service", "");
    await choose("Workspace", "");
    expect(paths()).toHaveLength(3);
  });

  it("tells everything about a request", async () => {
    const { user } = await openLive([
      liveRequest({
        path: "/slow",
        status: 502,
        duration_ms: 1234,
        consumer: "ann",
        country: "FR",
        request_id: "r-1",
      }),
      liveRequest({
        path: "/none",
        status: 404,
        duration_ms: 0.4,
        workspace: undefined,
        service: undefined,
        route: undefined,
      }),
    ]);
    const [none, slow] = screen.getAllByRole("row").slice(1) as [HTMLElement, HTMLElement];
    expect(none.textContent).toContain("No route");
    expect(none.textContent).toContain("0.4 ms");
    expect(within(slow).getByText("502").className).toBe("badge critical");
    expect(within(slow).getByRole("link", { name: "orders" }).getAttribute("href")).toBe(
      "/portal/w/default/routes/orders",
    );
    await user.click(within(slow).getByRole("button", { name: "GET /slow" }));
    const dialog = screen.getByRole("dialog");
    for (const text of ["1,234 ms", "ann", "192.0.2.1", "France", "r-1"])
      expect(within(dialog).getByText(text)).toBeTruthy();
    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    await user.click(within(none).getByRole("button", { name: "GET /none" }));
    expect(within(screen.getByRole("dialog")).getByText("No route")).toBeTruthy();
  });

  it("does not ask for anything while the tab of the browser is hidden", async () => {
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    const { api } = openPortal("?tab=requests");
    await screen.findByText("Waiting for requests");
    expect(readings(api)).toEqual([]);
    hidden.mockRestore();
    await waitFor(() => expect(readings(api)).toHaveLength(1), WAIT);
  });

  it("goes on after an error", async () => {
    const api = new FakeAdminApi();
    api.fail("GET /v1/traffic/requests?", 500, "the database is away");
    openPortal("?tab=requests", api);
    expect(await screen.findByText("the database is away")).toBeTruthy();
    await waitFor(() => expect(screen.queryByText("the database is away")).toBeNull(), WAIT);
  });
});
