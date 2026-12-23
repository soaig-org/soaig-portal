import { act, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FindingCount, FindingRequest, Findings } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { MANIFESTS, stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";
import { exceptionField, hoursOf, isIgnored, mayIgnore, routesOf } from "./security";

const SINCE = "2026-12-20T13:00:00Z";
const LAST_HOUR = "2026-12-21T12:00:00Z";

const count = (fields: Partial<FindingCount> = {}): FindingCount => {
  const route = { workspace: "default", route: "orders" };
  return { ...route, at: LAST_HOUR, finding: "attack", refused: false, requests: 1, ...fields };
};

const findings = (counts: FindingCount[]): Findings => ({ since: SINCE, counts, rules: [], requests: [] });

describe("hoursOf", () => {
  it("shows every hour of the day, with the requests that look like attacks", () => {
    const hours = hoursOf(
      findings([
        count({ at: SINCE, requests: 2 }),
        count({ requests: 3 }),
        count({ finding: "unreadable" }),
        count({ refused: true, requests: 5 }),
        count({ finding: "failed", requests: 100 }),
        count({ at: "2026-12-19T12:00:00Z", requests: 100 }),
      ]),
    );
    expect(hours).toHaveLength(24);
    expect(hours[0]).toEqual({ at: Date.parse(SINCE), passed: 2, refused: 0 });
    expect(hours[1]).toMatchObject({ passed: 0, refused: 0 });
    expect(hours[23]).toEqual({ at: Date.parse(LAST_HOUR), passed: 4, refused: 5 });
  });
});

describe("routesOf", () => {
  it("starts with the routes that let attacks through", () => {
    const routes = routesOf(
      findings([
        count({ route: "blocked", refused: true, requests: 9 }),
        count({ route: "quiet", finding: "incomplete", requests: 3 }),
        count({ route: "quiet", finding: "failed", requests: 1 }),
        count({ route: "open", requests: 2 }),
      ]),
    );
    expect(
      routes.map(({ route, passed, refused, notInspected }) => [route, passed, refused, notInspected]),
    ).toEqual([
      ["open", 2, 0, 0],
      ["blocked", 0, 9, 0],
      ["quiet", 0, 0, 4],
    ]);
  });
});

describe("exceptions", () => {
  const waf = MANIFESTS.find(({ name }) => name === "waf");

  it.each([
    ["ARGS:comment", "ARGS:comment"],
    ["ARGS:json.items.0.note", "ARGS:json.items.*.note"],
    ["ARGS:json.0.1", "ARGS:json.*.*"],
    ["REQUEST_HEADERS:v1.0", "REQUEST_HEADERS:v1.0"],
    [`ARGS:${"a".repeat(95)}`, `ARGS:${"a".repeat(95)}*`],
    ["REQUEST_PROTOCOL", ""],
  ])("proposes for the field %s: %s", (field, proposed) => {
    expect(exceptionField(field, waf)).toBe(proposed);
  });

  it("are for the rules that the schema accepts", () => {
    expect([942100, 200002, undefined].map((id) => mayIgnore(id, waf))).toEqual([true, false, false]);
    expect(mayIgnore(942100)).toBe(false);
    expect(exceptionField("ARGS:a")).toBe("");
  });

  it("are known when they already apply", () => {
    const exceptions = [{ rule: 1 }, { rule: 2, field: "ARGS:json.items.*.note" }];
    expect(isIgnored(exceptions, { id: 1, field: "ARGS:a" })).toBe(true);
    expect(isIgnored(exceptions, { id: 2, field: "ARGS:json.items.3.NOTE" })).toBe(true);
    expect(isIgnored(exceptions, { id: 2, field: "ARGS:json-items.3.note" })).toBe(false);
    expect(isIgnored(exceptions, { id: 2 })).toBe(false);
    expect(isIgnored(exceptions, { id: 3 })).toBe(false);
  });
});

const SQL = { id: 942100, message: "SQL Injection", fields: ["ARGS:json.items.0.note"] };

const request = (fields: Partial<FindingRequest> = {}): FindingRequest => ({
  workspace: "default",
  route: "orders",
  plugin_id: "id-firewall",
  at: LAST_HOUR,
  request_id: "7b74",
  method: "POST",
  path: "/orders",
  client: "192.0.2.1",
  finding: "attack",
  refused: false,
  score: 5,
  rules: [SQL, { name: "coupon", fields: [] }],
  ...fields,
});

function attacked() {
  const api = new FakeAdminApi();
  api.workspaces = ["default"];
  api.objects.plugins = [
    stored("firewall", { plugin: "waf", route: "orders", enabled: true, config: { mode: "detect" } }),
    stored("quota", { plugin: "rate-limiting", config: {} }),
  ];
  const { fields, ...sql } = SQL;
  const rule = { workspace: "default", route: "orders", plugin_id: "id-firewall", last_seen_at: LAST_HOUR };
  api.findings = {
    since: SINCE,
    counts: [
      count({ requests: 1200 }),
      count({ refused: true, requests: 34 }),
      count({ finding: "failed", requests: 7 }),
    ],
    rules: [
      { ...rule, ...sql, field: fields[0], requests: 1200 },
      { ...rule, name: "coupon", requests: 3 },
    ],
    requests: [
      request(),
      request({
        request_id: "8c85",
        path: "/large",
        consumer: "mobile",
        finding: "incomplete",
        refused: true,
      }),
    ],
  };
  return api;
}

describe("the page Security", () => {
  it("shows the attacks of the last day", async () => {
    const { user } = openPortal("security", attacked());
    const figure = await screen.findByText("Suspicious requests in 24 hours");
    expect(figure.nextElementSibling?.textContent).toBe("1,234");
    expect(screen.getByRole("table", { name: "Routes" }).textContent).toContain("ordersdefault1,200347");

    const chart = screen.getByRole("slider");
    expect(chart.getAttribute("aria-valuetext")).toMatch(/1,200 let through, 34 refused/);
    act(() => chart.focus());
    await user.keyboard("{ArrowLeft}{Enter}");
    expect(chart.getAttribute("aria-valuetext")).toMatch(/0 let through, 0 refused/);
    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("34 refused")).toBeTruthy();
    await user.tab();
    expect(screen.queryByText("34 refused")).toBeNull();
    const [column] = chart.querySelectorAll(".chart-column");
    if (column) await user.hover(column);
    expect(screen.getByText("0 refused")).toBeTruthy();
    await user.unhover(chart);
    expect(screen.queryByText("0 refused")).toBeNull();
  });

  it("only speaks of requests that were not inspected when there are some", async () => {
    const api = attacked();
    api.findings.counts = [count()];
    openPortal("security", api);
    await screen.findByRole("table", { name: "Routes" });
    expect(screen.queryByText("Not inspected")).toBeNull();
  });

  it("leads to what was found on a route", async () => {
    const { user } = openPortal("security", attacked());
    await user.click(await screen.findByRole("link", { name: "orders" }));
    expect(location.pathname).toMatch(/security\/default\/orders$/);
    expect(await screen.findByRole("table", { name: "Rules that match the most" })).toBeTruthy();
  });

  it("follows the gateways", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const { api } = openPortal("security", attacked());
    await screen.findByText("1,234");
    api.findings.counts = [count({ requests: 5000 })];
    act(() => void vi.advanceTimersByTime(10_000));
    expect((await screen.findAllByText("5,000")).length).toBeGreaterThan(0);
  });

  it("only shows the attacks on a workspace", async () => {
    const api = attacked();
    api.workspaces = ["default", "staging"];
    const { user } = openPortal("security", api);
    await screen.findByText("1,234");
    const main = within(screen.getByRole("main"));
    await user.selectOptions(main.getByLabelText("Workspace"), "staging");
    expect(location.search).toBe("?workspace=staging");
    expect(main.queryByText("1,234")).toBeNull();
  });

  it("says that nothing was found", async () => {
    const api = attacked();
    api.findings.counts = [];
    openPortal("security", api);
    expect(await screen.findByText("Nothing suspicious in the last 24 hours")).toBeTruthy();
  });

  it("proposes the plugin when no route has it", async () => {
    const { user } = openPortal("security");
    await user.click(await screen.findByRole("link", { name: "Turn on the plugin waf" }));
    expect(location.href).toMatch(/w\/default\/plugins\/\+new\?plugin=waf$/);
  });

  it("says what failed", async () => {
    const api = attacked();
    api.fail("GET /v1/findings", 500, "The control plane hit an unexpected error.");
    openPortal("security", api);
    expect(await screen.findByText("The control plane hit an unexpected error.")).toBeTruthy();
  });
});

describe("the page of a route", () => {
  it("shows why its requests look like attacks", async () => {
    const api = attacked();
    api.findings.requests.push(request({ request_id: "9d96", route: "carts", path: "/carts" }));
    openPortal("security/default/orders", api);
    const requests = within(await screen.findByRole("table", { name: "Last suspicious requests" }));
    expect(requests.getByText("Body too large")).toBeTruthy();
    expect(requests.getByText("mobile")).toBeTruthy();
    expect(requests.queryByText(/carts/)).toBeNull();
    expect(screen.getByRole("link", { name: "Open the route" }).getAttribute("href")).toMatch(
      /w\/default\/routes\/orders$/,
    );
  });

  it("says that nothing was found on it", async () => {
    openPortal("security/default/carts", attacked());
    expect(await screen.findByText("Nothing suspicious in the last 24 hours")).toBeTruthy();
  });

  it("says what failed", async () => {
    const api = attacked();
    api.fail("GET /v1/findings", 500, "The control plane hit an unexpected error.");
    openPortal("security/default/orders", api);
    expect(await screen.findByText("The control plane hit an unexpected error.")).toBeTruthy();
  });

  it("shows the start of a long list first", async () => {
    const api = attacked();
    api.findings.requests = Array.from({ length: 12 }, (_, i) => request({ request_id: `r${i}` }));
    const { user } = openPortal("security/default/orders", api);
    const requests = within(await screen.findByRole("table", { name: "Last suspicious requests" }));
    expect(requests.getAllByRole("button")).toHaveLength(5);
    await user.click(screen.getByRole("button", { name: "7 more" }));
    expect(requests.getAllByRole("button")).toHaveLength(12);
  });

  it("adds an exception from a false positive", async () => {
    const { api, user } = openPortal("security/default/orders", attacked());
    const requests = within(await screen.findByRole("table", { name: "Last suspicious requests" }));
    await user.click(requests.getByRole("button", { name: "Details of POST /orders" }));
    const details = within(screen.getByRole("dialog"));
    expect(details.getByText("7b74")).toBeTruthy();
    // A rule of the administrator is changed in the plugin, not ignored.
    await user.click(details.getByRole("button", { name: /^Ignore/ }));

    const dialog = within(screen.getByRole("dialog", { name: "Ignore the rule 942100?" }));
    expect(dialog.getByLabelText<HTMLInputElement>("Field").value).toBe("ARGS:json.items.*.note");
    api.fail("PUT /v1/workspaces/default/plugins/firewall", 422, "Refused.");
    await user.click(dialog.getByRole("button", { name: "Add the exception" }));
    expect(await dialog.findByText("Refused.")).toBeTruthy();
    await user.click(dialog.getByRole("button", { name: "Add the exception" }));

    expect(await screen.findByText(/The rule 942100 is ignored/)).toBeTruthy();
    expect(JSON.parse(api.bodies.at(-1) ?? "")).toEqual({
      name: "firewall",
      plugin: "waf",
      route: "orders",
      enabled: true,
      config: { mode: "detect", exceptions: [{ rule: 942100, field: "ARGS:json.items.*.note" }] },
    });
    expect(await screen.findByText("Now ignored")).toBeTruthy();
  });

  it("ignores a rule everywhere, without repeating what someone else just added", async () => {
    const { api, user } = openPortal("security/default/orders", attacked());
    await user.click(await screen.findByRole("button", { name: "Ignore the rule 942100" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Ignore the rule 942100" }));
    await user.clear(screen.getByLabelText("Field"));
    const [firewall] = api.objects.plugins;
    if (firewall) firewall.config = { exceptions: [{ rule: 942100 }] };
    await user.click(screen.getByRole("button", { name: "Add the exception" }));
    expect(await screen.findByText(/The rule 942100 is ignored/)).toBeTruthy();
    expect(api.requests.filter((sent) => sent.startsWith("PUT"))).toEqual([]);
  });

  it("only offers an exception to those who may edit", async () => {
    const api = attacked();
    api.signInAs({ name: "ada", administrator: false, roles: { default: "viewer" } });
    const { user } = openPortal("security/default/orders", api);
    await user.click(await screen.findByRole("button", { name: "Details of POST /orders" }));
    expect(screen.queryByRole("button", { name: /^Ignore/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
