import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ConsumerActivity, ServiceActivity } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { gateway, stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";
import { describeInfrastructure, type Sources } from "./infrastructure";
import { clusterId, consumerId, layOut, serviceId, workspaceId } from "./layout";

const service = (name: string, fields: Partial<ServiceActivity> = {}): ServiceActivity => {
  return { workspace: "shop", name, state: "ok", requests: 1, errors: 0, ...fields };
};
const consumer = (name: string, services: string[], workspace = "shop"): ConsumerActivity => {
  return { workspace, name, services, last_seen_at: "2026-12-21T12:00:00Z" };
};
const sources: Sources = {
  gateways: [gateway({ name: "pay.1", cluster: "pay", state: "offline" }), gateway({ name: "alone" })],
  clusters: [
    { name: "pay", workspaces: ["bank"], data_planes: 1 },
    { name: "empty", workspaces: [], data_planes: 0 },
  ],
  services: { bank: ["cards"], shop: ["orders", "stock"] },
  activity: {
    services: [service("stock", { state: "error" })],
    consumers: [consumer("mobile", ["orders", "stock"])],
  },
};

describe("describeInfrastructure", () => {
  it("puts the services in trouble first", () => {
    const { workspaces } = describeInfrastructure(sources);
    expect(workspaces[1]?.services.map(({ name }) => name)).toEqual(["stock", "orders"]);
  });

  it("keeps one workspace and what surrounds it", () => {
    const { clusters, workspaces, consumers } = describeInfrastructure(sources, "bank");
    expect(clusters.map(({ name }) => name)).toEqual(["pay", undefined]);
    expect(workspaces.map(({ name }) => name)).toEqual(["bank"]);
    expect(consumers).toEqual([]);
  });
});

describe("layOut", () => {
  const connections = (from: Sources) => {
    const found = layOut(describeInfrastructure(from)).connections;
    return Object.fromEntries(found.map((c) => [`${c.from} > ${c.to}`, c.tone]));
  };

  it("connects each element to what it serves", () => {
    expect(connections(sources)).toEqual({
      [`control-plane > ${clusterId("pay")}`]: "critical",
      [`${clusterId("pay")} > ${workspaceId("bank")}`]: "critical",
      [`control-plane > ${clusterId("empty")}`]: "configuration",
      [`control-plane > ${clusterId()}`]: "configuration",
      [`${clusterId()} > ${workspaceId("bank")}`]: "normal",
      [`${clusterId()} > ${workspaceId("shop")}`]: "normal",
      [`${serviceId("shop", "orders")} > ${consumerId("shop", "mobile")}`]: "normal",
      [`${serviceId("shop", "stock")} > ${consumerId("shop", "mobile")}`]: "critical",
    });
  });

  it("cuts long lists, and connects their last row", () => {
    const names = Array.from({ length: 24 }, (_, i) => `s${i}`);
    const activity = { services: [], consumers: [consumer("a", ["s22"]), consumer("b", ["s23"])] };
    const layout = layOut(describeInfrastructure({ ...sources, services: { shop: names }, activity }));
    expect(layout.workspaces.groups[0]?.rows.others).toBe(4);
    const starts = layout.connections
      .filter(({ from }) => from.startsWith("service"))
      .map((c) => c.path.split("C")[0]);
    expect(new Set(starts).size).toBe(1);
  });

  it("ignores a consumer whose workspace is not known yet", () => {
    const activity = { services: [], consumers: [consumer("new", ["x"], "new")] };
    expect(Object.keys(connections({ ...sources, activity })).join()).not.toContain("consumer");
  });

  it("never overlaps two groups", () => {
    const layout = layOut(describeInfrastructure(sources));
    const { groups: clusters } = layout.clusters;
    for (const [i, { y }] of clusters.slice(1).entries()) {
      expect(y).toBeGreaterThan((clusters[i]?.y ?? 0) + (clusters[i]?.height ?? 0));
    }
    const last = clusters.at(-1);
    expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual(layout.height);
  });

  it("counts a gateway that refused something as one in trouble", () => {
    const gateways = [gateway({ name: "up" }), gateway({ name: "stuck", last_error: "no" })];
    const { clusters } = layOut(describeInfrastructure({ ...sources, gateways, clusters: [] }));
    expect(clusters.groups.flatMap(({ problems }) => problems.map(({ name }) => name))).toEqual(["stuck"]);
  });
});

describe("layOut of a large infrastructure", () => {
  const many = <T,>(count: number, make: (index: number) => T) =>
    Array.from({ length: count }, (_, index) => make(index));
  /** Workspaces of ten services, each with its cluster and its consumer. The failing ones have five services down. */
  const large = (count: number, failing: number[]) => {
    const names = many(count, (i) => `w${i}`);
    const down = failing.flatMap((w) =>
      many(5, (i) => service(`s${i}`, { workspace: `w${w}`, state: "error" })),
    );
    return layOut(
      describeInfrastructure({
        gateways: [
          ...names.map((name) => gateway({ name: `c-${name}.1`, cluster: `c-${name}` })),
          gateway({ name: "alone" }),
        ],
        // In the opposite order: the layout puts them back in front of their workspace.
        clusters: names
          .toReversed()
          .map((name) => ({ name: `c-${name}`, workspaces: [name], data_planes: 1 })),
        services: Object.fromEntries(names.map((name) => [name, many(10, (i) => `s${i}`)])),
        activity: {
          services: down,
          consumers: names.map((name) => consumer(`user-of-${name}`, ["s1"], name)),
        },
      }),
    );
  };

  it("only keeps the services in trouble when all of them do not fit", () => {
    const { workspaces, height } = large(8, [3]);
    expect(height).toBeLessThanOrEqual(900);
    expect(workspaces.groups.map(({ rows }) => rows.items.length)).toEqual([0, 0, 0, 3, 0, 0, 0, 0]);
    expect(workspaces.groups[3]?.rows.others).toBe(2);
  });

  it("only counts them when these do not fit either", () => {
    const { workspaces } = large(12, [0, 1, 2, 3, 4, 5]);
    expect(workspaces.groups.every(({ level }) => level === "summary")).toBe(true);
    expect(workspaces.groups[0]?.problems).toHaveLength(5);
  });

  it("keeps the groups in trouble when it leaves some out", () => {
    const { workspaces } = large(60, [59]);
    expect(workspaces.groups).toHaveLength(40);
    expect(workspaces.others).toBe(20);
    expect(workspaces.groups.at(-1)?.group.name).toBe("w59");
  });

  it("puts the clusters and the consumers in front of their workspace", () => {
    const { connections, consumers, clusters } = large(12, []);
    expect(clusters.groups.slice(0, 3).map(({ group }) => group.name)).toEqual(["c-w0", "c-w1", "c-w2"]);
    expect(consumers.rows.map(({ workspace }) => workspace).slice(0, 3)).toEqual(["w0", "w1", "w2"]);
    // The gateways without cluster would add one curve for each workspace.
    expect(connections).toHaveLength(13 + 12 + 12);
  });
});

describe("InfrastructurePage", () => {
  const deployed = () => {
    const api = new FakeAdminApi();
    api.workspaces = ["default"];
    api.objects.services = ["fine", "broken", "weak", "quiet"].map((name) => stored(name));
    api.gateways = [gateway({ name: "payments.a1", cluster: "payments" }), gateway({ name: "alone" })];
    api.activity = {
      services: [
        service("fine", { workspace: "default" }),
        service("broken", { workspace: "default", state: "error", last_error_status: 502 }),
        service("weak", { workspace: "default", state: "degraded", targets: 3, unhealthy_targets: 1 }),
      ],
      consumers: [consumer("mobile-app", ["fine", "broken"], "default")],
    };
    return api;
  };
  const rowOf = async (name: string) =>
    within((await screen.findByRole("link", { name })).closest("li") as HTMLElement);

  it("shows what is deployed and its state", async () => {
    openPortal("infrastructure", deployed());
    expect((await rowOf("fine")).getByText("OK")).toBeTruthy();
    expect((await rowOf("broken")).getByText("HTTP 502")).toBeTruthy();
    expect((await rowOf("weak")).getByText("Targets down: 1/3")).toBeTruthy();
    expect((await rowOf("quiet")).getByText("No traffic")).toBeTruthy();
    expect((await rowOf("a1")).getByText("Synchronized")).toBeTruthy();
    expect(screen.getByRole("link", { name: "mobile-app" }).title).toMatch("mobile-app used fine, broken");
    expect(screen.getByText("Without cluster")).toBeTruthy();
    expect(screen.getByText("No gateway connected")).toBeTruthy();
    // What the curves draw.
    expect(screen.getByText("Serves every workspace")).toBeTruthy();
    expect(screen.getAllByText(/^Workspaces served: /).length).toBeGreaterThan(0);
  });

  it("shows the connections of what is pointed at", async () => {
    const { user } = openPortal("infrastructure", deployed());
    const strong = () => document.querySelectorAll('[data-strong="true"]').length;
    const link = await screen.findByRole("link", { name: "mobile-app" });
    expect(strong()).toBe(0);
    await user.hover(link);
    expect(strong()).toBe(2);
    await user.unhover(link);
    expect(strong()).toBe(0);
    act(() => link.focus());
    expect(strong()).toBe(2);
    act(() => link.blur());
    expect(strong()).toBe(0);
  });

  it("sums up what does not fit, and opens the map of a workspace", async () => {
    const api = deployed();
    api.workspaces = Array.from({ length: 45 }, (_, i) => `w${i}`);
    api.activity = {
      services: api.workspaces.map((workspace) => service("weak", { workspace, state: "degraded" })),
      consumers: [
        consumer("a", ["fine"], "w1"),
        consumer("b", ["fine"], "w1"),
        consumer("c", ["fine"], "w2"),
      ],
    };
    const { user } = openPortal("infrastructure", api);
    expect(await screen.findByText(/^This map is summed up/)).toBeTruthy();
    expect(screen.getAllByText("Problems: 1/4")).toHaveLength(40);
    expect(screen.getByRole("link", { name: "5 more" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Consumers: 2" }).title).toMatch(/^a used .*\nb used/);
    expect(screen.getByRole("link", { name: "c" })).toBeTruthy();
    await user.click(screen.getByRole("link", { name: "w1" }));
    expect(location.search).toBe("?workspace=w1");
    expect(await screen.findByRole("link", { name: "fine" })).toBeTruthy();
    expect(screen.queryByText(/^This map is summed up/)).toBeNull();
  });

  it("chooses a workspace", async () => {
    const api = deployed();
    api.workspaces = ["default", "staging"];
    const { user } = openPortal("infrastructure", api);
    await screen.findByRole("option", { name: "Every workspace" });
    const select = screen.getAllByRole("combobox", { name: "Workspace" }).at(-1) as HTMLElement;
    await waitFor(() => expect(within(select).getByRole("option", { name: "staging" })).toBeTruthy());
    await user.selectOptions(select, "staging");
    expect(location.search).toBe("?workspace=staging");
    expect(screen.queryByRole("link", { name: "mobile-app" })).toBeNull();
    await user.selectOptions(select, "Every workspace");
    expect(location.search).toBe("");
  });

  it("follows the activity and the configuration", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-21T12:00:00Z") });
    const { api } = openPortal("infrastructure", deployed());
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(screen.getByText("HTTP 502")).toBeTruthy();
    api.activity = { services: [], consumers: [] };
    api.objects.services = Array.from({ length: 21 }, (_, i) => stored(`new-${i}`));
    api.version = 8;
    await act(() => vi.advanceTimersByTimeAsync(5_100));
    expect(screen.queryByText("HTTP 502")).toBeNull();
    expect(screen.getByRole("link", { name: "new-0" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "1 more" })).toBeTruthy();
    expect(screen.getByText("None for 5 minutes")).toBeTruthy();
  });

  it("tells when the control plane stops answering", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-21T12:00:00Z") });
    const { api } = openPortal("infrastructure", deployed());
    await act(() => vi.advanceTimersByTimeAsync(100));
    api.fail("GET /v1/data-planes", 500, "The control plane hit an unexpected error.");
    await act(() => vi.advanceTimersByTimeAsync(5_000));
    expect(screen.getByText("No answer")).toBeTruthy();
  });
});
