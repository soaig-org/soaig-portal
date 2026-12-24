import { describe, expect, it } from "vitest";
import type { PluginManifest, StoredObject } from "../api/types";
import { stored } from "../testing/fixtures";
import {
  beforeAuthentication,
  isMovable,
  moveBeyond,
  moveByOne,
  type Place,
  type Row,
  rowsAt,
} from "./pluginOrder";

const manifest = (name: string, priority: number, fields: Partial<PluginManifest> = {}): PluginManifest => ({
  name,
  version: "1.0.0",
  priority,
  phases: ["access"],
  schema: {},
  ...fields,
});
const MANIFESTS = [
  manifest("key-auth", 1000, { category: "authentication" }),
  manifest("rate-limiting", 900),
  manifest("waf", 870),
  manifest("fluent-bit", 20, { phases: ["log"] }),
  manifest("http-log", 20, { phases: ["log"] }),
];

const plugin = (name: string, plugin: string, fields = {}) => stored(name, { plugin, ...fields });
const show = (rows: Row[]) =>
  rows.map(({ binding, isOwn, replacedBy }) =>
    [binding.name, isOwn ? "own" : "inherited", replacedBy?.name].filter(Boolean).join(" "),
  );
const ROUTE: Place = { route: "orders", service: "shop" };

describe("rowsAt", () => {
  const plugins = [
    plugin("quota", "rate-limiting"),
    plugin("shop-quota", "rate-limiting", { service: "shop" }),
    plugin("orders-quota", "rate-limiting", { route: "orders" }),
    plugin("app-quota", "rate-limiting", { consumer: "app" }),
    plugin("orders-app-quota", "rate-limiting", { route: "orders", consumer: "app" }),
    plugin("key", "key-auth"),
    plugin("other-waf", "waf", { service: "other" }),
    plugin("shop-waf", "waf", { service: "shop", enabled: false }),
    plugin("logs", "http-log", { route: "orders", enabled: false }),
  ];

  it.each<[string, Place, string[]]>([
    [
      "a route",
      ROUTE,
      [
        "key inherited",
        "orders-app-quota own",
        "orders-quota own",
        "shop-quota inherited orders-quota",
        "quota inherited orders-quota",
        "logs own",
      ],
    ],
    [
      "a service",
      { service: "shop" },
      ["key inherited", "shop-quota own", "quota inherited shop-quota", "shop-waf own"],
    ],
    [
      "a consumer",
      { consumer: "app" },
      ["key inherited", "app-quota own", "orders-app-quota own", "quota inherited app-quota"],
    ],
    ["the workspace", {}, ["key own", "quota own"]],
  ])("shows what is set on %s and what it inherits", (_, place, expected) => {
    expect(show(rowsAt(place, plugins, MANIFESTS))).toEqual(expected);
  });

  it("gives one position to a plugin, the one of the settings that win for everyone", () => {
    const rows = rowsAt(
      ROUTE,
      [
        plugin("key", "key-auth"),
        plugin("quota", "rate-limiting", { priority: 5000 }),
        plugin("orders-quota", "rate-limiting", { route: "orders", priority: 1100 }),
        plugin("orders-app-quota", "rate-limiting", { route: "orders", consumer: "app" }),
        plugin("app-waf", "waf", { route: "orders", consumer: "app" }),
      ],
      MANIFESTS,
    );
    expect(rows.map(({ binding, position }) => `${binding.name} ${position}`)).toEqual([
      "orders-app-quota 1100",
      "orders-quota 1100",
      "quota 1100",
      "key 1000",
      "app-waf 870",
    ]);
    expect(rows.filter(isMovable).map(({ binding }) => binding.name)).toEqual(["orders-quota"]);
  });
});

describe("moves", () => {
  const move = (plugins: StoredObject[], name: string, step: -1 | 1) => {
    const rows = rowsAt({}, plugins, MANIFESTS);
    return moveByOne(rows.find(({ binding }) => binding.name === name) as Row, step, rows, MANIFESTS);
  };
  const chain = [plugin("key", "key-auth"), plugin("quota", "rate-limiting"), plugin("waf", "waf")];

  it("finds a number between two plugins", () => {
    expect(move(chain, "waf", -1)).toEqual({ priority: 950 });
  });

  it("leaves some room beside the first and the last one", () => {
    expect(move(chain, "quota", -1)).toEqual({ priority: 1011 });
    expect(move(chain, "quota", 1)).toEqual({ priority: 859 });
  });

  it("removes the number that is no longer useful", () => {
    const moved = [...chain.slice(0, 2), plugin("waf", "waf", { priority: 950 })];
    expect(move(moved, "waf", 1)).toEqual({ priority: undefined });
  });

  it("stops at the ends", () => {
    expect(move(chain, "key", -1)).toBeUndefined();
    expect(move(chain, "waf", 1)).toBeUndefined();
  });

  it("goes further when two plugins leave no room", () => {
    const logs = [plugin("a", "fluent-bit"), plugin("b", "http-log"), plugin("waf", "waf")];
    // Between two plugins with the same number, only the names decide.
    expect(move(logs, "waf", 1)).toEqual({ priority: 10 });
    expect(move([plugin("key", "key-auth", { priority: 10_000 }), plugin("waf", "waf")], "waf", -1)).toBe(
      undefined,
    );
  });

  it("moves to the other side of the plugin where it is dropped", () => {
    const rows = rowsAt({}, chain, MANIFESTS);
    const [key, quota, waf] = rows as [Row, Row, Row];
    expect(moveBeyond(waf, key, rows, MANIFESTS)).toEqual({ priority: 1011 });
    expect(moveBeyond(key, quota, rows, MANIFESTS)).toEqual({ priority: 884 });
    expect(moveBeyond(key, key, rows, MANIFESTS)).toBeUndefined();
  });
});

describe("beforeAuthentication", () => {
  const early = (...plugins: StoredObject[]) =>
    beforeAuthentication(rowsAt({}, plugins, MANIFESTS), MANIFESTS);

  it("names the plugins that no longer wait for it", () => {
    expect(early(plugin("key", "key-auth"), plugin("quota", "rate-limiting"))).toEqual([]);
    expect(early(plugin("key", "key-auth"), plugin("quota", "rate-limiting", { priority: 1100 }))).toEqual([
      "rate-limiting",
    ]);
    expect(
      early(plugin("key", "key-auth", { priority: 10 }), plugin("waf", "waf"), plugin("logs", "http-log")),
    ).toEqual(["waf"]);
  });

  it("ignores what is off", () => {
    expect(
      early(plugin("key", "key-auth", { enabled: false }), plugin("waf", "waf", { priority: 1100 })),
    ).toEqual([]);
  });
});
