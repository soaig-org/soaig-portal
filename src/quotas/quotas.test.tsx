import { act, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { TokenBudget } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { gateway, stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";
import { countConsumers, quotasOf, stateOf } from "./quotas";

const budget = (used: number, fields: Partial<TokenBudget> = {}): TokenBudget => ({
  workspace: "default",
  consumer: "ann",
  plugin_id: "id-budget",
  window: "month",
  limit: 1000,
  used,
  remaining: Math.max(0, 1000 - used),
  resets_at: "2027-01-01T00:00:00Z",
  shared: true,
  last_used_at: "2026-12-21T12:00:00Z",
  ...fields,
});

describe("quotas", () => {
  it("are nearly used up from 80%", () => {
    expect([799, 800, 999, 1000, 1200].map((used) => stateOf(budget(used)))).toEqual([
      "fine",
      "nearly",
      "nearly",
      "used-up",
      "used-up",
    ]);
  });

  it("start with the closest to their limit", () => {
    const budgets = [budget(10), budget(900, { workspace: "staging" }), budget(50, { limit: 100 })];
    expect(quotasOf(budgets).map(({ used }) => used)).toEqual([900, 50, 10]);
    expect(quotasOf(budgets, "default").map(({ used }) => used)).toEqual([50, 10]);
    expect(countConsumers(budgets)).toBe(2);
  });
});

function limited(...budgets: TokenBudget[]) {
  const api = new FakeAdminApi();
  api.workspaces = ["default"];
  api.objects.plugins = [stored("budget", { plugin: "token-budget", config: {} })];
  api.budgets = budgets;
  return api;
}

const table = () => screen.findByRole("table", { name: "Consumers" });

describe("the page Quotas", () => {
  it("shows what each consumer used, and leads to its quota", async () => {
    const { user } = openPortal(
      "quotas",
      limited(
        budget(996.6, { window: "day" }),
        budget(1200, { consumer: "bob" }),
        budget(10, { plugin_id: "gone" }),
      ),
    );
    const rows = within(await table()).getAllByRole("row");
    expect(rows[1]?.textContent).toMatch(/^bob Used updefaultThis month1,200 of 1,000120%0Jan 1, 2027/);
    expect(rows[2]?.textContent).toMatch(/^ann NearlydefaultToday996.6 of 1,00099%/);
    expect(rows[3]?.textContent).toMatch(/^ann defaultThis month10 of 1,0001%990.*–/);
    expect(screen.getByRole("meter", { name: "Consumption of bob, This month" })).toBeTruthy();
    expect(screen.getByText("Budgets used up").nextElementSibling?.textContent).toBe("1");
    expect(screen.getByText("Consumers with a budget in use").nextElementSibling?.textContent).toBe("2");
    expect(screen.queryByLabelText("Search a consumer")).toBeNull();
    const [quota] = screen.getAllByRole("link", { name: "budget" });
    if (quota) await user.click(quota);
    expect(location.pathname).toMatch(/w\/default\/plugins\/budget$/);
  });

  it("finds a consumer among many", async () => {
    const many = Array.from({ length: 25 }, (_, i) => budget(900 - i, { consumer: `user-${i}` }));
    const { user } = openPortal("quotas", limited(...many));
    expect(within(await table()).getAllByRole("row")).toHaveLength(21);
    await user.click(screen.getByRole("button", { name: "5 more" }));
    expect(within(await table()).getAllByRole("row")).toHaveLength(26);
    await user.type(screen.getByLabelText("Search a consumer"), "USER-24");
    expect(within(await table()).getAllByRole("row")).toHaveLength(2);
    await user.type(screen.getByLabelText("Search a consumer"), "0");
    expect(screen.getByText("No consumer matches this search.")).toBeTruthy();
  });

  it("warns when several gateways count alone", async () => {
    const api = limited(budget(10, { shared: false }));
    api.gateways = [gateway(), gateway({ name: "gateway-2" })];
    openPortal("quotas", api);
    expect(await screen.findByText(/counted by each gateway alone/)).toBeTruthy();
  });

  it("follows the gateways", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const { api } = openPortal("quotas", limited(budget(10)));
    await screen.findByText("10 of 1,000");
    expect(screen.queryByText(/counted by each gateway alone/)).toBeNull();
    api.budgets = [budget(500)];
    act(() => void vi.advanceTimersByTime(10_000));
    expect(await screen.findByText("500 of 1,000")).toBeTruthy();
  });

  it("only shows a workspace, and says that nothing was used", async () => {
    const api = limited(budget(10));
    api.workspaces = ["default", "staging"];
    const { user } = openPortal("quotas", api);
    await table();
    await user.selectOptions(within(screen.getByRole("main")).getByLabelText("Workspace"), "staging");
    expect(location.search).toBe("?workspace=staging");
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByRole("link", { name: "Set a budget" }).getAttribute("href")).toMatch(
      /w\/staging\/plugins\/\+new\?plugin=token-budget$/,
    );
  });

  it("says that no token was used yet", async () => {
    openPortal("quotas", limited());
    expect(await screen.findByText("No token used yet")).toBeTruthy();
  });

  it("explains the plugin when nobody has a quota", async () => {
    const api = limited();
    api.objects.plugins = [];
    api.signInAs({ name: "ada", administrator: false, roles: { default: "viewer" } });
    openPortal("quotas", api);
    expect(await screen.findByText("No token budget on the models")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Set a budget" })).toBeNull();
  });

  it("says what failed", async () => {
    const api = limited();
    api.fail("GET /v1/token-budgets", 500, "The control plane hit an unexpected error.");
    openPortal("quotas", api);
    expect(await screen.findByText("The control plane hit an unexpected error.")).toBeTruthy();
  });
});
