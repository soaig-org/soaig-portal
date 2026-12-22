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
      gateway({ name: "gone", state: "offline", status: null }),
    ];
    openPortal("", api);
    const row = async (name: string) =>
      (await screen.findByRole("link", { name })).closest("tr") as HTMLElement;
    expect(within(await row("up")).getByText("Synchronized")).toBeTruthy();
    expect(within(await row("late")).getByText("Synchronizing")).toBeTruthy();
    expect(within(await row("late")).getByText("version 6 / 7")).toBeTruthy();
    expect(within(await row("stuck")).getByText("Configuration refused")).toBeTruthy();
    expect(within(await row("gone")).getByText("Offline")).toBeTruthy();
    expect(screen.getByText("Gateways synchronized: 1/3")).toBeTruthy();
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
