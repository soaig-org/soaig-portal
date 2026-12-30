import { describe, expect, it } from "vitest";
import type { PluginManifest } from "../api/types";
import { stored } from "../testing/fixtures";
import { layOut } from "./pathLayout";
import { groupByScope, pathOf, type Step } from "./requestPath";

const manifest = (name: string, priority: number, phases: string[]): PluginManifest => ({
  name,
  version: "1.0.0",
  priority,
  phases,
  schema: {},
});

const MANIFESTS = [
  manifest("logs", 20, ["access", "body_filter", "log"]),
  manifest("metrics", 20, ["log"]),
  manifest("limit", 900, ["access", "header_filter"]),
  manifest("key", 1000, ["access"]),
];

const route = stored("orders", { service: "shop" });
const plugin = (name: string, type: string, scope = {}) => stored(name, { plugin: type, ...scope });
const names = (steps: Step[]) => steps.map(({ applied }) => applied.name);

describe("pathOf", () => {
  it("follows the priorities, then the names, in each phase", () => {
    const plugins = [
      plugin("a", "metrics"),
      plugin("b", "logs"),
      plugin("c", "limit", { service: "shop" }),
      plugin("d", "key", { route: "orders" }),
    ];
    const path = pathOf(plugins, MANIFESTS, route);
    expect(names(path.request)).toEqual(["d", "c", "b"]);
    expect(names(path.response)).toEqual(["c", "b"]);
    expect(names(path.end)).toEqual(["b", "a"]);
  });

  it("follows the priority of the settings that win, without those of a consumer", () => {
    const plugins = [
      plugin("a", "key"),
      plugin("b", "limit", { priority: 500 }),
      plugin("c", "limit", { route: "orders", priority: 1100 }),
      plugin("d", "limit", { consumer: "app" }),
    ];
    expect(names(pathOf(plugins, MANIFESTS, route, "app").request)).toEqual(["d", "a"]);
    expect(names(pathOf(plugins, MANIFESTS, route).request)).toEqual(["c", "a"]);
    const other = stored("other", { service: "shop" });
    expect(names(pathOf(plugins, MANIFESTS, other).request)).toEqual(["a", "b"]);
  });

  it("leaves out what is off, and what belongs to another object", () => {
    const plugins = [
      plugin("off", "key", { enabled: false }),
      plugin("service", "key", { service: "other" }),
      plugin("route", "key", { route: "other" }),
      plugin("consumer", "key", { consumer: "app" }),
    ];
    expect(pathOf(plugins, MANIFESTS, route)).toEqual({ request: [], response: [], end: [] });
  });

  // The same cases as resolve and config_of, in soaig-core.
  it.each([
    [{}, { service: "shop" }],
    [{ service: "shop" }, { route: "orders" }],
    [{ route: "orders" }, { consumer: "app" }],
    [{ consumer: "app" }, { consumer: "app", service: "shop" }],
    [
      { consumer: "app", service: "shop" },
      { consumer: "app", route: "orders" },
    ],
  ])("prefers to %j what applies to %j", (wide, precise) => {
    const plugins = [plugin("wide", "limit", wide), plugin("precise", "limit", precise)];
    for (const list of [plugins, plugins.toReversed()])
      expect(names(pathOf(list, MANIFESTS, route, "app").request)).toEqual(["precise"]);
  });

  it("comes back to a wider setting when the precise one is off", () => {
    const plugins = [plugin("wide", "key"), plugin("precise", "key", { route: "orders", enabled: false })];
    expect(names(pathOf(plugins, MANIFESTS, route).request)).toEqual(["wide"]);
  });

  it("tells what is replaced, once for each other scope", () => {
    const plugins = [
      plugin("everything", "key"),
      plugin("consumer", "key", { consumer: "app" }),
      plugin("consumer-route", "key", { consumer: "app", route: "orders" }),
    ];
    const [step] = pathOf(plugins, MANIFESTS, route, "app").request;
    expect(step?.applied.name).toBe("consumer-route");
    expect(step?.replaced.map(({ name }) => name)).toEqual(["everything"]);
  });
});

describe("groupByScope", () => {
  it("goes from everything to a consumer, in the order the plugins run", () => {
    const plugins = [
      plugin("app", "limit", { consumer: "app", route: "orders" }),
      plugin("z", "key"),
      plugin("b", "limit"),
      plugin("a", "limit"),
      plugin("unknown", "third-party"),
      plugin("orders", "key", { route: "orders" }),
    ];
    const groups = groupByScope(plugins, MANIFESTS);
    expect(groups.map(({ title, objects }) => [title, ...objects.map(({ name }) => name)])).toEqual([
      ["On everything", "z", "a", "b", "unknown"],
      ["On a route", "orders"],
      ["For a consumer", "app"],
    ]);
  });
});

describe("layOut", () => {
  it("goes straight from the client to a plugin of the same lane, and turns to reach another", () => {
    const { start, request, line } = layOut(
      pathOf([plugin("a", "key"), plugin("b", "limit", { route: "orders" })], MANIFESTS, route),
    );
    const [key, limit] = request;
    expect(key?.y).toBe(start.y);
    expect(limit?.y).toBeGreaterThan(start.y);
    expect(line).toMatch(new RegExp(`^M${start.x} ${start.y}H${key?.x}H\\d+Q`));
    expect(line).toContain(`H${limit?.x}`);
  });

  it("puts the service that is called under every plugin, those of a service included", () => {
    const { service, request, response } = layOut(
      pathOf(
        [plugin("a", "limit", { service: "shop" }), plugin("b", "logs", { consumer: "app" })],
        MANIFESTS,
        route,
        "app",
      ),
    );
    for (const stop of [...request, ...response]) expect(service.y).toBeGreaterThan(stop.y);
  });

  it("gives less room to the lanes where nothing stops", () => {
    const { lanes, endLine, finish } = layOut(pathOf([], MANIFESTS, route));
    expect(lanes.map(({ isEmpty }) => isEmpty)).toEqual([false, true, true, true, false]);
    expect(lanes[3]?.height).toBeLessThan(lanes[0]?.height ?? 0);
    expect(endLine).toBe(`M${finish.x} ${finish.y}`);
  });
});
