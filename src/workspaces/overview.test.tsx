import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ServiceActivity } from "../api/types";
import type { Sources } from "../infrastructure/infrastructure";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { gateway } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";
import { overviewOf } from "./overview";

const service = (workspace: string, name: string, fields: Partial<ServiceActivity> = {}): ServiceActivity => {
  return { workspace, name, state: "ok", requests: 10, errors: 0, ...fields };
};

describe("overviewOf", () => {
  const sources: Sources = {
    gateways: [
      gateway({ name: "pay.1", cluster: "pay" }),
      gateway({ name: "pay.2", cluster: "pay", state: "offline" }),
      gateway({ name: "old.1", cluster: "old", state: "offline" }),
    ],
    clusters: [
      { name: "pay", workspaces: ["bank", "blog", "idle", "new", "shop"], data_planes: 2 },
      { name: "old", workspaces: ["legacy", "shop"], data_planes: 1 },
    ],
    services: {
      bank: ["cards"],
      blog: ["posts", "images"],
      idle: ["quiet"],
      legacy: ["soap"],
      new: [],
      shop: ["orders", "stock"],
    },
    activity: {
      services: [
        service("bank", "cards"),
        service("blog", "posts", { state: "degraded", errors: 1 }),
        service("shop", "orders", { state: "error", requests: 30, errors: 20 }),
        service("shop", "stock", { state: "degraded", errors: 2 }),
      ],
      consumers: [
        { workspace: "shop", name: "app", services: ["orders"], last_seen_at: "2026-12-21T12:00:00Z" },
      ],
    },
  };

  it("puts the workspaces in trouble first", () => {
    expect(overviewOf(sources).map(({ name, state }) => [name, state])).toEqual([
      ["legacy", "unserved"],
      ["shop", "error"],
      ["blog", "degraded"],
      ["bank", "ok"],
      ["idle", "idle"],
      ["new", "empty"],
    ]);
  });

  it("adds up the services, the gateways and the consumers of a workspace", () => {
    expect(overviewOf(sources).find(({ name }) => name === "shop")).toEqual({
      name: "shop",
      state: "error",
      failing: 2,
      services: 2,
      gateways: { online: 1, total: 3 },
      traffic: { requests: 40, errors: 22, consumers: 1 },
    });
  });

  it("only keeps the workspaces of a cluster", () => {
    expect(overviewOf(sources, "old").map(({ name }) => name)).toEqual(["legacy", "shop"]);
    expect(overviewOf(sources, "unknown")).toEqual([]);
  });

  it("does not take an unknown activity for an absence of traffic", () => {
    const overviews = overviewOf({ ...sources, activity: undefined });
    expect(overviews[0]?.state).toBe("unserved");
    const bank = overviews.find(({ name }) => name === "bank");
    expect(bank).toMatchObject({ state: undefined, traffic: undefined });
  });
});

describe("workspaces on the home page", () => {
  const table = async () => within(await screen.findByRole("table", { name: "Workspaces" }));
  const cells = (row: HTMLElement) =>
    within(row)
      .getAllByRole("cell")
      .map((cell) => cell.textContent);

  it("sums up each workspace, and leads to its services and its map", async () => {
    const api = new FakeAdminApi();
    api.activity.services = [service("staging", "orders", { state: "error", requests: 8, errors: 6 })];
    openPortal("", api);
    await screen.findByText("Services in trouble: 1/1");
    const [, first, second] = (await table()).getAllByRole("row") as HTMLElement[];
    expect(cells(first as HTMLElement)).toEqual(["Services in trouble: 1/1", "1", "1/1", "8", "75%", "0"]);
    expect(cells(second as HTMLElement)).toEqual(["No traffic", "1", "1/1", "0", "–", "0"]);
    const links = within(first as HTMLElement).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/portal/w/staging/services",
      "/portal/infrastructure?workspace=staging",
    ]);
  });

  it("cuts a long list, until the user asks for all of it", async () => {
    const api = new FakeAdminApi();
    api.workspaces = Array.from({ length: 11 }, (_, i) => `team-${i}`);
    const { user } = openPortal("", api);
    expect((await table()).getAllByRole("row")).toHaveLength(1 + 8);
    await user.click(screen.getByRole("button", { name: "3 more" }));
    expect((await table()).getAllByRole("row")).toHaveLength(1 + 11);
    expect(screen.queryByRole("button", { name: /more/ })).toBeNull();
  });

  it("shows nothing to a user without workspace", async () => {
    const api = new FakeAdminApi();
    api.workspaces = [];
    openPortal("", api);
    await screen.findByRole("table", { name: "Gateways" });
    expect(screen.queryByRole("table", { name: "Workspaces" })).toBeNull();
  });

  it("tells why the activity is missing, and still shows the rest", async () => {
    const api = new FakeAdminApi();
    api.fail("GET /v1/activity", 500, "The control plane hit an unexpected error.");
    openPortal("", api);
    const [, first] = (await table()).getAllByRole("row") as HTMLElement[];
    expect(cells(first as HTMLElement)).toEqual(["–", "1", "1/1", "–", "–", "–"]);
    expect(await screen.findByText("The control plane hit an unexpected error.")).toBeTruthy();
  });
});
