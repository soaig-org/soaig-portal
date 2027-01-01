import { act, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { gateway } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

describe("FleetPage", () => {
  it("shows each gateway and its state", async () => {
    const api = new FakeAdminApi();
    api.gateways = [
      gateway({ name: "up" }),
      gateway({ name: "late", state: "outdated", snapshot_version: 6 }),
      gateway({ name: "stuck", state: "outdated", snapshot_version: 6, last_error: "no" }),
      gateway({ name: "without-the-new-key", last_error: "the signature is not valid" }),
      gateway({
        name: "gone",
        state: "offline",
        last_error: "no",
        status: null,
        last_seen_at: new Date(Date.now() - 750_000).toISOString(),
      }),
    ];
    openPortal("", api);
    const row = async (name: string) =>
      (await screen.findByRole("link", { name })).closest("tr") as HTMLElement;
    expect(within(await row("up")).getByText("Synchronized")).toBeTruthy();
    expect(within(await row("late")).getByText("Synchronizing")).toBeTruthy();
    expect(within(await row("late")).getByText("version 6 / 7")).toBeTruthy();
    expect(within(await row("stuck")).getByText("Configuration refused")).toBeTruthy();
    expect(within(await row("without-the-new-key")).getByText("Configuration refused")).toBeTruthy();
    const offline = within(await row("gone")).getByText("Offline for 12 min");
    expect(offline.title).toMatch(/^Last report: /);
    // A gateway that answers reports every few seconds: its last report tells nothing.
    expect(screen.queryByText(/ago$/)).toBeNull();
  });

  it("warns about the gateways that run an older Soaig, in the cluster on screen", async () => {
    const api = new FakeAdminApi();
    api.gateways = [
      gateway({ name: "pay.1", cluster: "payments", agent_version: "0.3.0", upgrade_needed: true }),
      gateway({ name: "alone" }),
      gateway({ name: "silent", agent_version: "" }),
    ];
    const { user } = openPortal("", api);
    const old = (await screen.findByRole("link", { name: "pay.1" })).closest("tr") as HTMLElement;
    expect(within(old).getByText("0.3.0")).toBeTruthy();
    // Its configuration is the last one all the same.
    expect(within(old).getByText("Synchronized")).toBeTruthy();
    expect(screen.getAllByText("To upgrade")).toHaveLength(1);
    expect(screen.getByText("Gateways to upgrade: 1")).toBeTruthy();
    expect(screen.getByText(/The control plane runs Soaig 0.4.0/)).toBeTruthy();
    await user.selectOptions(screen.getByRole("combobox", { name: "Cluster" }), "payments");
    expect(screen.getByText("Gateways to upgrade: 1")).toBeTruthy();
  });

  it("groups the gateways by cluster, the ones without cluster last", async () => {
    const api = new FakeAdminApi();
    api.gateways = [
      gateway({ name: "alone" }),
      gateway({ name: "shop.1", cluster: "shop" }),
      gateway({ name: "pay.1", cluster: "payments" }),
      gateway({ name: "pay.2", cluster: "payments", state: "offline" }),
    ];
    openPortal("", api);
    const table = within(await screen.findByRole("table", { name: "Gateways" }));
    const names = table.getAllByRole("rowheader").map((header) => header.textContent?.trim());
    expect(names).toEqual(["payments", "pay.1", "pay.2", "shop", "shop.1", "Without cluster", "alone"]);
    expect(table.getByRole("link", { name: "payments" }).getAttribute("href")).toBe(
      "/portal/clusters/payments",
    );
    expect(table.getByText("Online: 1/2")).toBeTruthy();
  });

  it("does not speak of clusters when there is none", async () => {
    openPortal();
    const table = within(await screen.findByRole("table", { name: "Gateways" }));
    expect(table.queryByText("Without cluster")).toBeNull();
  });

  it("computes the traffic while it stays open", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-21T12:00:00Z") });
    const { api } = openPortal();
    await act(() => vi.advanceTimersByTimeAsync(0));
    const requests = { "1xx": 0, "2xx": 1090, "3xx": 0, "4xx": 0, "5xx": 10 };
    api.gateways = [
      gateway({ last_seen_at: "2026-12-21T12:00:10Z", status: { started_at: 1797854400, requests } }),
    ];
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(screen.getByText("10%")).toBeTruthy();
    expect(screen.getByRole("slider")).toBeTruthy();
  });

  it("follows the gateway that reports most often, when it is online", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-21T12:00:00Z") });
    const api = new FakeAdminApi();
    api.gateways = [
      gateway({ report_period: 2 }),
      gateway({ name: "gone", state: "offline", report_period: 1 }),
      gateway({ name: "slow", report_period: 60 }),
    ];
    openPortal("", api);
    await act(() => vi.advanceTimersByTimeAsync(0));
    api.gateways = [gateway({ name: "newcomer" })];
    await act(() => vi.advanceTimersByTimeAsync(1_900));
    expect(screen.queryByRole("rowheader", { name: /newcomer/ })).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.getByRole("rowheader", { name: /newcomer/ })).toBeTruthy();
  });

  it("explains how to start when there is no gateway", async () => {
    const api = new FakeAdminApi();
    api.gateways = [];
    openPortal("", api);
    expect(await screen.findByText("No gateway yet")).toBeTruthy();
  });

  it("tells when the control plane stops answering", async () => {
    const api = new FakeAdminApi();
    api.fail("GET /v1/data-planes", 500, "The control plane hit an unexpected error.");
    openPortal("", api);
    expect(await screen.findByText("The control plane hit an unexpected error.")).toBeTruthy();
  });
});

describe("saturation", () => {
  const load = (id: number, saturated: boolean) => ({
    id,
    cpu: saturated ? 0.98 : 0.2,
    event_loop_lag: saturated ? 0.0334 : 0.0003,
    event_loop_lag_max: 0.06,
    saturated,
  });
  const status = {
    connections_active: 1200,
    connections_limit: 32768,
    saturated: true,
    worker_load: [load(0, true), load(1, false)],
  };

  it("marks the saturated gateways, unless they are offline", async () => {
    const api = new FakeAdminApi();
    api.gateways = [
      gateway({ name: "full", status }),
      gateway({ name: "calm" }),
      gateway({ name: "gone", state: "offline", status }),
    ];
    openPortal("", api);
    const full = (await screen.findByRole("link", { name: "full" })).closest("tr") as HTMLElement;
    expect(within(full).getByText("Saturated")).toBeTruthy();
    expect(screen.getAllByText("Saturated")).toHaveLength(1);
  });

  it("shows which worker is full", async () => {
    const api = new FakeAdminApi();
    api.gateways = [gateway({ status })];
    openPortal("gateways/gateway-1", api);
    expect(await screen.findByText("This gateway is saturated")).toBeTruthy();
    expect(screen.getByText("1,200 / 32,768")).toBeTruthy();
    const worker = screen.getByRole("meter", { name: "Worker 0" }).parentElement as HTMLElement;
    expect(within(worker).getByText("98%")).toBeTruthy();
    expect(within(worker).getByText("Full")).toBeTruthy();
    expect(within(worker).getByText("Waiting time: 33 ms on average, 60 ms at most")).toBeTruthy();
    expect(screen.getByText("Waiting time: 0.3 ms on average, 60 ms at most")).toBeTruthy();
  });

  it("shows nothing of the workers of an older gateway", async () => {
    openPortal("gateways/gateway-1");
    await screen.findByText("Unhealthy");
    expect(screen.queryByText("Load of the workers")).toBeNull();
  });
});

describe("clusters in the fleet", () => {
  const inClusters = () => {
    const api = new FakeAdminApi();
    api.gateways = [gateway({ name: "pay.1", cluster: "payments" }), gateway({ name: "alone" })];
    return api;
  };

  it("shows the gateways of one cluster, or all of them", async () => {
    const { user } = openPortal("", inClusters());
    const select = await screen.findByRole("combobox", { name: "Cluster" });
    await user.selectOptions(select, "payments");
    expect(location.search).toBe("?cluster=payments");
    expect(screen.queryByRole("link", { name: "alone" })).toBeNull();
    expect(screen.getByRole("link", { name: "pay.1" })).toBeTruthy();
    expect(document.activeElement).toBe(select);
    await user.selectOptions(select, "Every cluster");
    expect(screen.getByRole("link", { name: "alone" })).toBeTruthy();
  });

  it("has nothing to choose without a cluster", async () => {
    openPortal();
    await screen.findByRole("link", { name: "gateway-1" });
    expect(screen.queryByRole("combobox", { name: "Cluster" })).toBeNull();
  });
});

describe("GatewayPage", () => {
  it("details a gateway", async () => {
    openPortal("gateways/gateway-1");
    expect(await screen.findByText("Unhealthy")).toBeTruthy();
    expect(screen.getByRole("meter", { name: "Metrics" })).toBeTruthy();
    expect(screen.getByRole("meter", { name: "custom" })).toBeTruthy();
    expect(screen.getByText("jwt")).toBeTruthy();
  });

  it("shows why a configuration was refused, before any report", async () => {
    const api = new FakeAdminApi();
    api.gateways = [gateway({ state: "outdated", last_error: "unknown plugin", status: null })];
    openPortal("gateways/gateway-1", api);
    expect(await screen.findByText("unknown plugin")).toBeTruthy();
    expect(screen.getByText("No upstream has a health check.")).toBeTruthy();
  });

  it("says that the gateway is to upgrade", async () => {
    const api = new FakeAdminApi();
    api.gateways = [gateway({ agent_version: "0.3.0", upgrade_needed: true })];
    openPortal("gateways/gateway-1", api);
    expect(await screen.findByText("This gateway runs an older version of Soaig")).toBeTruthy();
    expect(screen.getByText("0.3.0")).toBeTruthy();
  });

  it("says that a gateway is unknown", async () => {
    openPortal("gateways/other");
    expect(await screen.findByText("This gateway is not known.")).toBeTruthy();
  });
});
