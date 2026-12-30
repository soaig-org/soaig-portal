import { useEffect } from "react";
import { useApi } from "../api/session";
import type { CostBudgets, Costs } from "../api/types";
import { type Resource, useResource } from "../api/useResource";
import { useReports } from "../fleet/useReports";

/** How long the menu waits before it looks again for a first cost. */
const FIRST_COST_PERIOD = 60_000;

/** Follows the costs of a month, the current one by default, while the page is open. */
export function useCosts(month?: string, workspace?: string): Resource<Costs> {
  const api = useApi();
  const costs = useResource(`costs of ${month} in ${workspace}`, () => api.costs({ month, workspace }));
  useReports(costs.reload);
  return costs;
}

/** Follows what is spent of the budgets this month. */
export function useCostBudgets(workspace?: string): Resource<CostBudgets> {
  const api = useApi();
  const budgets = useResource(`cost budgets in ${workspace}`, () => api.costBudgets(workspace));
  useReports(budgets.reload);
  return budgets;
}

/** Tells whether a call ever had a price, or has a budget: the menu stays short without the plugin. */
export function useHasCosts(): boolean {
  const api = useApi();
  const first = useResource("first cost", async () => {
    const { months } = await api.costs({});
    return months.length > 0 || (await api.costBudgets()).items.length > 0;
  });
  const hasCosts = first.data ?? false;
  const { reload } = first;
  useEffect(() => {
    if (hasCosts) return;
    const timer = setInterval(reload, FIRST_COST_PERIOD);
    return () => clearInterval(timer);
  }, [reload, hasCosts]);
  return hasCosts;
}
