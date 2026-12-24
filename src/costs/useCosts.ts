import { useEffect } from "react";
import { useApi } from "../api/session";
import type { CostBudgets, Costs } from "../api/types";
import { type Resource, useResource } from "../api/useResource";

// The gateways report every 10 seconds.
const PERIOD = 10_000;
/** How long the menu waits before it looks again for a first cost. */
const FIRST_COST_PERIOD = 60_000;

/** Reads something again and again, until the page closes or isOver. */
function useRepeated<T>({ reload }: Resource<T>, period: number, isOver = false) {
  useEffect(() => {
    if (isOver) return;
    const timer = setInterval(reload, period);
    return () => clearInterval(timer);
  }, [reload, period, isOver]);
}

/** Follows the costs of a month, the current one by default, while the page is open. */
export function useCosts(month?: string, workspace?: string): Resource<Costs> {
  const api = useApi();
  const costs = useResource(`costs of ${month} in ${workspace}`, () => api.costs({ month, workspace }));
  useRepeated(costs, PERIOD);
  return costs;
}

/** Follows what is spent of the budgets this month. */
export function useCostBudgets(workspace?: string): Resource<CostBudgets> {
  const api = useApi();
  const budgets = useResource(`cost budgets in ${workspace}`, () => api.costBudgets(workspace));
  useRepeated(budgets, PERIOD);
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
  useRepeated(first, FIRST_COST_PERIOD, hasCosts);
  return hasCosts;
}
