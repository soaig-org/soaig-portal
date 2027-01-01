import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Ban, FindingCount, FindingCountry, FindingRequest, Findings } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { MANIFESTS, stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";
import {
  countriesOf,
  exceptionField,
  hoursOf,
  isIgnored,
  mayIgnore,
  routesOf,
  workspacesOf,
} from "./security";

const SINCE = "2026-12-20T13:00:00Z";
const LAST_HOUR = "2026-12-21T12:00:00Z";

const count = (fields: Partial<FindingCount> = {}): FindingCount => {
  const route = { workspace: "default", route: "orders" };
  return { ...route, at: LAST_HOUR, finding: "attack", refused: false, requests: 1, ...fields };
};

const findings = (counts: FindingCount[]): Findings => ({
  since: SINCE,
  counts,
  countries: [],
  rules: [],
  requests: [],
});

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
  it("starts with the routes that have the most alerts", () => {
    const routes = routesOf(
      findings([
        count({ route: "blocked", refused: true, requests: 9 }),
        count({ route: "quiet", finding: "incomplete", requests: 3 }),
        count({ route: "quiet", finding: "failed", requests: 1 }),
        count({ route: "open", requests: 2 }),
        count({ route: "both", requests: 1 }),
        count({ route: "both", refused: true, requests: 1 }),
      ]),
    );
    expect(
      routes.map(({ route, passed, refused, notInspected }) => [route, passed, refused, notInspected]),
    ).toEqual([
      ["blocked", 0, 9, 0],
      ["open", 2, 0, 0],
      ["both", 1, 1, 0],
      ["quiet", 0, 0, 4],
    ]);
  });
});

describe("workspacesOf", () => {
  it("adds the routes of each workspace, and starts with the most alerts", () => {
    const routes = routesOf(
      findings([
        count({ workspace: "shop", route: "carts", requests: 5 }),
        count({ route: "orders", requests: 4 }),
        count({ route: "users", refused: true, requests: 3 }),
        count({ route: "users", finding: "failed", requests: 2 }),
      ]),
    );
    expect(workspacesOf(routes)).toMatchObject([
      { workspace: "default", passed: 4, refused: 3, notInspected: 2, routes: [{}, {}] },
      { workspace: "shop", passed: 5, refused: 0, notInspected: 0, routes: [{ route: "carts" }] },
    ]);
  });
});

const from = (country: string, fields: Partial<FindingCountry> = {}): FindingCountry => {
  const { at, ...kind } = count();
  return { ...kind, country, ...fields };
};

const banIn = (country?: string): Ban => ({
  workspace: "default",
  address: "203.0.113.7",
  country,
  route: "orders",
  attacks: 10,
  bans: 1,
  banned_at: LAST_HOUR,
  expires_at: LAST_HOUR,
});

describe("countriesOf", () => {
  it("starts with the countries that attack the most", () => {
    const countries = [
      from("FR"),
      from("BR", { requests: 4 }),
      from("BR", { route: "carts", refused: true, requests: 5 }),
      from("US", { finding: "failed", requests: 100 }),
    ];
    const bans = [banIn("BR"), banIn("CA"), banIn("CA"), banIn()];
    expect(countriesOf({ ...findings([]), countries }, bans)).toEqual([
      { code: "BR", requests: 9, passed: 4, refused: 5, banned: 1 },
      { code: "FR", requests: 1, passed: 1, refused: 0, banned: 0 },
      { code: "CA", requests: 0, passed: 0, refused: 0, banned: 2 },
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
    countries: [],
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

/** The figure of the summary, which the table repeats. */
const FIGURE = { selector: "dd" };
const ALERTS = "Alerts by workspace, in 24 hours";
const alerts = () => within(screen.getByRole("table", { name: ALERTS }));
const rowsOf = (table: Pick<typeof screen, "getAllByRole">) =>
  table
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.textContent);

describe("the page Security", () => {
  it("shows the attacks of the last day", async () => {
    const { user } = openPortal("security", attacked());
    const figure = await screen.findByText("Suspicious requests in 24 hours");
    expect(figure.nextElementSibling?.textContent).toBe("1,234");
    expect(rowsOf(alerts())).toEqual(["default1,2341,200347", "orders1,2341,200347"]);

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
    await screen.findByRole("table", { name: ALERTS });
    expect(screen.queryByText("Not inspected")).toBeNull();
  });

  it("leads to what was found on a route", async () => {
    const { user } = openPortal("security", attacked());
    await screen.findByText("1,234", FIGURE);
    await user.click(alerts().getByRole("link", { name: "orders" }));
    expect(location.pathname).toMatch(/security\/default\/orders$/);
    expect(await screen.findByRole("table", { name: "Rules that match the most" })).toBeTruthy();
  });

  it("compares the workspaces, and opens one on its routes", async () => {
    const api = attacked();
    api.workspaces = ["default", "staging"];
    api.findings.counts = [
      count({ requests: 2 }),
      count({ workspace: "staging", route: "carts", requests: 3 }),
    ];
    const { user } = openPortal("security", api);
    const staging = await screen.findByRole("button", { name: "staging" });
    expect(rowsOf(alerts())).toEqual(["staging330", "default220"]);
    await user.click(staging);
    expect(staging.getAttribute("aria-expanded")).toBe("true");
    expect(rowsOf(alerts())).toEqual(["staging330", "carts330", "default220"]);
    await user.click(staging);
    expect(rowsOf(alerts())).toEqual(["staging330", "default220"]);
  });

  it("shows the last suspicious requests of every workspace", async () => {
    const api = attacked();
    api.workspaces = ["default", "staging"];
    api.findings.requests = [
      request({ workspace: "staging", route: "carts", path: "/carts", request_id: "latest" }),
      ...Array.from({ length: 11 }, (_, i) => request({ request_id: `request-${i}` })),
    ];
    const { user } = openPortal("security", api);
    const requests = within(await screen.findByRole("table", { name: "Last suspicious requests" }));
    expect(rowsOf(requests)).toHaveLength(10);
    expect(rowsOf(requests)[0]).toContain("POST /cartscartsstaging");
    await user.click(screen.getByRole("button", { name: "2 more" }));
    expect(rowsOf(requests)).toHaveLength(12);

    await user.selectOptions(
      within(screen.getByRole("main")).getByRole("combobox", { name: "Workspace" }),
      "default",
    );
    const own = within(screen.getByRole("table", { name: "Last suspicious requests" }));
    expect(own.queryByRole("columnheader", { name: "Workspace" })).toBeNull();
    expect(rowsOf(own).join()).not.toContain("/carts");
  });

  it("follows the gateways", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const { api } = openPortal("security", attacked());
    await screen.findByText("1,234", FIGURE);
    api.findings.counts = [count({ requests: 5000 })];
    act(() => void vi.advanceTimersByTime(10_000));
    expect((await screen.findAllByText("5,000")).length).toBeGreaterThan(0);
  });

  it("only shows the attacks on a workspace", async () => {
    const api = attacked();
    api.workspaces = ["default", "staging"];
    const { user } = openPortal("security", api);
    await screen.findByText("1,234", FIGURE);
    const main = within(screen.getByRole("main"));
    await user.selectOptions(main.getByLabelText("Workspace"), "staging");
    expect(location.search).toBe("?workspace=staging");
    expect(main.queryByText("1,234", FIGURE)).toBeNull();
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

describe("the attacks by country", () => {
  const TITLE = "Suspicious requests by country, in 24 hours";

  function attackedFromAbroad() {
    const api = attacked();
    api.workspaces = ["default", "staging"];
    api.findings.counts.push(count({ workspace: "staging", route: "carts" }));
    api.findings.countries = [
      from("FR", { requests: 1200 }),
      from("BR", { refused: true, requests: 34 }),
      from("XX", { workspace: "staging", route: "carts" }),
    ];
    api.findings.requests = [request({ country: "FR" }), request({ path: "/brazil", country: "BR" })];
    api.bans = [banIn("BR")];
    return api;
  }
  const world = async () => within((await screen.findByText(TITLE)).closest("section") as HTMLElement);

  it("lists the countries, with their banned addresses", async () => {
    openPortal("security", attackedFromAbroad());
    const rows = (await world()).getAllByRole("row").map((row) => row.textContent);
    expect(rows.slice(1)).toEqual(["France1,20000", "Brazil0341", "Unknown country100"]);
  });

  it("stays away when no country is known", async () => {
    openPortal("security", attacked());
    await screen.findByText("1,234", FIGURE);
    expect(screen.queryByText(TITLE)).toBeNull();
  });

  it("shows the attacks of a country, then all of them again", async () => {
    const { user } = openPortal("security", attackedFromAbroad());
    const brazil = (await world()).getByRole("button", { name: "Brazil" });
    await user.click(brazil);
    expect(brazil.getAttribute("aria-pressed")).toBe("true");
    expect(rowsOf(alerts())).toEqual(["default34034", "orders34034"]);
    const requests = within(screen.getByRole("table", { name: "Last suspicious requests" }));
    expect(requests.getAllByRole("button")).toHaveLength(1);
    await user.click(requests.getByRole("button", { name: "Details of POST /brazil" }));
    expect(within(screen.getByRole("dialog")).getByText("Brazil")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Close" }));

    await user.click(screen.getByRole("button", { name: "Every country" }));
    expect(alerts().getByRole("button", { name: "staging" })).toBeTruthy();
    expect(brazil.getAttribute("aria-pressed")).toBe("false");
  });

  it("chooses a country on the map, under the pointer", async () => {
    openPortal("security", attackedFromAbroad());
    const map = await world();
    const [france] = document.querySelectorAll(".world circle");
    if (!france) throw new Error("no disc");
    fireEvent.pointerEnter(france);
    expect(map.getByText("1,200 let through")).toBeTruthy();
    fireEvent.pointerUp(france);
    fireEvent.pointerLeave(france);
    expect(screen.getByRole("heading", { name: "France" })).toBeTruthy();
    const row = map.getByRole("row", { name: /Brazil/ });
    fireEvent.pointerEnter(row);
    expect(map.getByText("Banned addresses: 1")).toBeTruthy();
    fireEvent.pointerLeave(row);
    fireEvent.pointerUp(france);
    expect(screen.queryByRole("heading", { name: "France" })).toBeNull();
  });

  it("forgets the country with the workspace", async () => {
    const { user } = openPortal("security", attackedFromAbroad());
    await user.click((await world()).getByRole("button", { name: "France" }));
    await user.selectOptions(
      within(screen.getByRole("main")).getByRole("combobox", { name: "Workspace" }),
      "staging",
    );
    expect(screen.queryByRole("heading", { name: "France" })).toBeNull();
    expect((await world()).getAllByRole("row")).toHaveLength(2);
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
