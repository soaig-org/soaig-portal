import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Cost, CostBudget } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";
import { groupCosts, groupModels, monthAfter, paceOf, totalsOf } from "./costs";

const cost = (price: number, calls: number, fields: Partial<Cost> = {}): Cost => ({
  workspace: "default",
  service: "orders",
  route: "orders-read",
  consumer: "ann",
  price,
  currency: "EUR",
  calls,
  cost: price * calls,
  ...fields,
});

/** What a model consumed, at 2 for a million tokens of any kind. */
const tokens = (
  model: string | undefined,
  counts: Partial<Record<NonNullable<Cost["token_type"]>, number>>,
  fields: Partial<Cost> = {},
): Cost[] =>
  Object.entries(counts).map(([type, count]) =>
    cost(2, 0, {
      token_type: type as Cost["token_type"],
      provider: "openai",
      model,
      tokens: count,
      cost: (2 * count) / 1_000_000,
      ...fields,
    }),
  );

describe("costs", () => {
  it("have one total for each currency", () => {
    const costs = [cost(1, 2), cost(5, 2, { currency: "USD" }), cost(2, 3)];
    expect(totalsOf(costs)).toEqual([
      { currency: "USD", calls: 2, cost: 10 },
      { currency: "EUR", calls: 5, cost: 8 },
    ]);
  });

  it("are grouped, the most expensive first", () => {
    const costs = [
      cost(1, 2),
      cost(1, 5, { consumer: undefined }),
      cost(1, 1, { route: "orders-write" }),
      cost(1, 2, { workspace: "staging" }),
    ];
    const summary = (by: Parameters<typeof groupCosts>[1]) =>
      groupCosts(costs, by).map(({ workspace, name, cost, share }) => [workspace, name, cost, share]);
    expect(summary("consumer")).toEqual([
      ["default", undefined, 5, 0.5],
      ["default", "ann", 3, 0.3],
      ["staging", "ann", 2, 0.2],
    ]);
    expect(summary("workspace")).toEqual([
      ["default", "default", 8, 0.8],
      ["staging", "staging", 2, 0.2],
    ]);
    expect(groupCosts([cost(0, 3)], "route")[0]?.share).toBe(0);
  });

  it("are added by model, the most expensive first", () => {
    const costs = [
      cost(0, 9),
      ...tokens("small", { input: 1_000_000, cached_input: 500_000, output: 100 }),
      ...tokens("large", { output: 3_000_000 }),
      ...tokens("small", { cache_write: 10 }, { consumer: "bob" }),
      ...tokens(undefined, { input: 4 }, { workspace: "staging" }),
    ];
    expect(
      groupModels(costs).map(({ workspace, model, input, output, cost }) => [
        workspace,
        model,
        input,
        output,
        cost,
      ]),
    ).toEqual([
      ["default", "large", 0, 3_000_000, 6],
      ["default", "small", 1_500_010, 100, 3.00022],
      ["staging", undefined, 4, 0, 0.000008],
    ]);
  });

  it("are estimated at the pace of the month", () => {
    expect(monthAfter("2026-12", 1)).toBe("2027-01");
    expect(monthAfter("2026-01", -1)).toBe("2025-12");
    expect(paceOf("2026-11", Date.parse("2026-11-16T00:00:00Z"))).toBe(2);
    expect(paceOf("2026-11", Date.parse("2026-12-16T00:00:00Z"))).toBeUndefined();
  });
});

function priced(costs: Record<string, Cost[]>) {
  const api = new FakeAdminApi();
  api.workspaces = ["default", "staging"];
  api.costs = costs;
  return api;
}

const december = [
  cost(0.01, 100, { service: "payments", route: "pay" }),
  cost(0.012, 50, { service: "payments", route: "pay" }),
  cost(0.002, 1000, { consumer: "bob" }),
  cost(0.00001, 3, { consumer: undefined, workspace: "staging" }),
];

const figure = (name: string) => screen.getByText(name).nextElementSibling?.textContent;
const table = (name: string) => screen.findByRole("table", { name });
const rowsOf = (found: HTMLElement) =>
  within(found)
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent)
        .join(" "),
    );

describe("the page Costs", () => {
  beforeEach(() => void vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-16T12:00:00Z")));
  afterEach(() => void vi.restoreAllMocks());

  it("shows what the month costs, and the one before", async () => {
    openPortal("costs", priced({ "2026-12": december, "2026-11": [cost(1, 7)] }));
    expect(rowsOf(await table("Costs"))).toEqual([
      "default 1,000 56% €2.00",
      "default 150 44% €1.60",
      "staging 3 0% €0.00003",
    ]);
    expect(figure("Since the start of the month")).toBe("€3.60");
    expect(figure("End of the month, at this pace")).toBe("€7.20");
    await waitFor(() => expect(figure("Month before")).toBe("€7.00"));
    expect(figure("Calls counted")).toBe("1,153");
    expect(screen.getByRole("button", { name: "Without consumer" })).toBeTruthy();
  });

  it("opens the detail of a group, by route and by price", async () => {
    const { user } = openPortal("costs", priced({ "2026-12": december }));
    await user.click(await screen.findByRole("button", { name: "ann" }));
    expect(rowsOf(await table("Detail of ann"))).toEqual([
      "payments pay Calls €0.01 100 €1.00",
      "payments pay Calls €0.012 50 €0.60",
    ]);
    await user.click(screen.getByRole("button", { name: "ann" }));
    expect(screen.queryByRole("table", { name: "Detail of ann" })).toBeNull();

    await user.selectOptions(screen.getByLabelText("Group by"), "Workspace");
    await user.click(screen.getByRole("button", { name: "staging" }));
    expect(rowsOf(await table("Detail of staging"))).toEqual([
      "Without consumer orders orders-read Calls €0.00001 3 €0.00003",
    ]);
  });

  it("shows what each model consumed, and the price of its tokens", async () => {
    const costs = [
      cost(0, 4),
      ...tokens("large-1", { input: 1_000_000, cached_input: 2_000_000, output: 500_000 }),
      ...tokens(undefined, { cache_write: 1_000_000 }),
    ];
    const { user } = openPortal("costs", priced({ "2026-12": costs }));
    const models = await table("Models");
    // On a small screen, the keyboard has to reach the table to scroll it.
    expect(screen.getByRole("region", { name: "Models" }).tabIndex).toBe(0);
    expect(rowsOf(models)).toEqual(["openai 3,000,000 500,000 €7.00", "openai 1,000,000 0 €2.00"]);
    expect(within(models).getByRole("rowheader", { name: "Other models" })).toBeTruthy();
    expect(figure("Calls counted")).toBe("4");
    await user.click(screen.getByRole("button", { name: "ann" }));
    expect(rowsOf(await table("Detail of ann"))).toEqual([
      "orders orders-read Input tokens from the cache, large-1 €2.00 per million 2,000,000 €4.00",
      "orders orders-read Input tokens, large-1 €2.00 per million 1,000,000 €2.00",
      "orders orders-read Input tokens written to the cache, Other models €2.00 per million 1,000,000 €2.00",
      "orders orders-read Output tokens, large-1 €2.00 per million 500,000 €1.00",
      "orders orders-read Calls €0.00 4 €0.00",
    ]);
  });

  it("goes to another month and to one workspace", async () => {
    const { user } = openPortal("costs", priced({ "2026-12": december, "2026-11": [cost(1, 7)] }));
    await table("Costs");
    await user.selectOptions(screen.getByLabelText("Month"), "November 2026");
    await waitFor(() => expect(figure("Whole month")).toBe("€7.00"));
    expect(screen.queryByText("End of the month, at this pace")).toBeNull();
    await user.selectOptions(within(screen.getByRole("main")).getByLabelText("Workspace"), "staging");
    expect(location.search).toBe("?workspace=staging&month=2026-11");
    expect(await screen.findByText("No cost this month")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Set a price" }).getAttribute("href")).toMatch(
      /w\/staging\/plugins\/\+new\?plugin=pricing$/,
    );
  });

  it("exports the month, and says what failed", async () => {
    const saved: string[] = [];
    vi.stubGlobal(
      "URL",
      Object.assign(URL, { createObjectURL: () => "blob:costs", revokeObjectURL: vi.fn() }),
    );
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(`${this.download} ${this.href}`);
    });
    const { api, user } = openPortal("costs?workspace=default", priced({ "2026-12": december }));
    const button = await screen.findByRole("button", { name: "Export as CSV" });
    await user.click(button);
    expect(saved).toEqual(["costs-2026-12-default.csv blob:costs"]);
    const request = "GET /v1/costs?format=csv&month=2026-12&workspace=default";
    expect(api.requests).toContain(request);
    api.fail(request, 500, "The control plane hit an unexpected error.");
    await user.click(button);
    expect(await screen.findByText("The control plane hit an unexpected error.")).toBeTruthy();
  });

  it("does not offer to set a price where the plugin is not allowed", async () => {
    const api = priced({});
    api.allowedPlugins.default = ["key-auth"];
    openPortal("costs", api);
    expect(await screen.findByText("No call has a price yet")).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole("link", { name: "Set a price" })).toBeNull());
  });

  it("explains the plugin when nothing has a price", async () => {
    const api = priced({});
    api.signInAs({ name: "ada", administrator: false, roles: { "*": "viewer" } });
    openPortal("costs", api);
    expect(await screen.findByText("No call has a price yet")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Set a price" })).toBeNull();
  });

  it("says what failed", async () => {
    const api = priced({});
    api.fail("GET /v1/costs?format=json&month=2026-12", 500, "The control plane hit an unexpected error.");
    openPortal("costs?month=2026-12", api);
    expect(await screen.findByText("The control plane hit an unexpected error.")).toBeTruthy();
  });
});

describe("the budgets", () => {
  const budget = (name: string, spent: number, fields: Partial<CostBudget> = {}): CostBudget => ({
    plugin_id: name,
    workspace: "default",
    name,
    currency: "EUR",
    budget: 200,
    spent,
    alert_at: 0.8,
    over_budget: "alert",
    ...fields,
  });
  const budgets = "Budgets of the month";

  it("tell what is spent, the closest to their end first", async () => {
    const api = priced({ "2026-12": december, "2026-11": [cost(1, 7)] });
    api.costBudgets = [
      budget("all", 20, { workspace: "staging" }),
      budget("maps", 199.99, { service: "maps", over_budget: "block" }),
      budget("sms", 210, { route: "sms", consumer: "ann", over_budget: "block" }),
      budget("mail", 200, { service: "mail" }),
    ];
    const { user } = openPortal("costs", api);
    const found = await table(budgets);
    expect(rowsOf(found)).toEqual([
      "default Route sms, Consumer ann €210.00 of €200.00105% The calls are refused",
      "default Service mail €200.00 of €200.00100% An alert only",
      "default Service maps €199.99 of €200.0099% The calls are refused",
      "staging The whole workspace €20.00 of €200.0010% An alert only",
    ]);
    const names = within(found).getAllByRole("rowheader");
    expect(names.map((name) => name.textContent)).toEqual([
      "sms Calls refused",
      "mail Over budget",
      "maps Nearly spent",
      "all ",
    ]);
    expect(within(found).getByRole("link", { name: "maps" }).getAttribute("href")).toMatch(
      /w\/default\/plugins\/maps$/,
    );
    await user.selectOptions(screen.getByLabelText("Month"), "November 2026");
    await waitFor(() => expect(screen.queryByRole("table", { name: budgets })).toBeNull());
  });

  it("tell what each consumer spent of its own", async () => {
    const api = priced({ "2026-12": december });
    const each = { plugin_id: "ai", each_consumer: true, over_budget: "block" } as const;
    api.costBudgets = [
      budget("ai", 10),
      budget("ai", 200, { ...each, consumer: "ann" }),
      budget("ai", 50, { ...each }),
      budget("ai", 100, { ...each, consumer: "bob" }),
    ];
    openPortal("costs", api);
    expect(rowsOf(await table(budgets))).toEqual([
      "Consumer ann €200.00 of €200.00100% The calls are refused",
      "Consumer bob €100.00 of €200.0050% The calls are refused",
      "Without consumer €50.00 of €200.0025% The calls are refused",
      "The whole workspace €10.00 of €200.005% An alert only",
    ]);
  });

  it("are shown before the first call, in one workspace", async () => {
    const api = priced({});
    api.costBudgets = [budget("all", 0), budget("other", 0, { workspace: "staging" })];
    openPortal("costs?workspace=default", api);
    expect(rowsOf(await table(budgets))).toEqual(["The whole workspace €0.00 of €200.000% An alert only"]);
    expect(
      within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Costs" }),
    ).toBeTruthy();
  });

  it("say what failed", async () => {
    const api = priced({ "2026-12": december });
    api.fail("GET /v1/cost-budgets", 500, "The control plane hit an unexpected error.");
    openPortal("costs", api);
    expect(await screen.findByText("The control plane hit an unexpected error.")).toBeTruthy();
    expect(await table("Costs")).toBeTruthy();
  });
});

describe("the menu", () => {
  it("shows the costs once a call has a price", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const { api } = openPortal("workspaces", priced({}));
    const menu = await screen.findByRole("navigation", { name: "Main" });
    await waitFor(() => expect(api.requests).toContain("GET /v1/costs?format=json"));
    expect(within(menu).queryByRole("link", { name: "Costs" })).toBeNull();
    api.costs = { "2026-12": december };
    act(() => void vi.advanceTimersByTime(60_000));
    expect(await within(menu).findByRole("link", { name: "Costs" })).toBeTruthy();
  });
});
