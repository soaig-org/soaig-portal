import type { Cost } from "../api/types";

/** The plugin that gives a price to the calls. */
export const PRICING = "pricing";

/** What the page can add the costs by. */
export const GROUPINGS = ["consumer", "service", "route", "workspace"] as const;
export type Grouping = (typeof GROUPINGS)[number];

export interface Total {
  calls: number;
  cost: number;
}

export interface CostGroup extends Total {
  key: string;
  workspace: string;
  /** Absent for the calls without consumer. */
  name?: string;
  currency: string;
  /** Part of what this currency cost, from 0 to 1. */
  share: number;
  costs: Cost[];
}

/** What a model consumed over the month, and what it cost. */
export interface ModelCost {
  key: string;
  workspace: string;
  provider: string;
  /** Absent for the models that no price names. */
  model?: string;
  currency: string;
  /** Every kind of input, the one read from a cache included. */
  input: number;
  output: number;
  cost: number;
}

const totalOf = (costs: Cost[]): Total => ({
  calls: costs.reduce((sum, { calls }) => sum + calls, 0),
  cost: costs.reduce((sum, { cost }) => sum + cost, 0),
});

/** Currencies are never converted: each one has its total, the largest first. */
export function totalsOf(costs: Cost[]): (Total & { currency: string })[] {
  return [...Map.groupBy(costs, ({ currency }) => currency)]
    .map(([currency, found]) => ({ currency, ...totalOf(found) }))
    .sort((a, b) => b.cost - a.cost);
}

/** Two workspaces may use the same name for different things. */
const keyOf = ({ workspace, currency, ...cost }: Cost, grouping: Grouping) =>
  JSON.stringify([workspace, grouping === "workspace" ? null : cost[grouping], currency]);

/** Adds the costs by consumer, service, route or workspace, the most expensive first. */
export function groupCosts(costs: Cost[], grouping: Grouping): CostGroup[] {
  const totals = new Map(totalsOf(costs).map(({ currency, cost }) => [currency, cost]));
  return [...Map.groupBy(costs, (cost) => keyOf(cost, grouping))]
    .flatMap(([key, found]) => {
      const [first] = found;
      if (!first) return [];
      const { workspace, currency } = first;
      const total = totalOf(found);
      const share = total.cost / (totals.get(currency) || 1);
      return [{ key, workspace, name: first[grouping], currency, share, costs: found, ...total }];
    })
    .sort((a, b) => b.cost - a.cost || b.calls - a.calls);
}

const tokensOf = (costs: Cost[]) => costs.reduce((sum, { tokens = 0 }) => sum + tokens, 0);

/** Adds the tokens by model, the most expensive first. */
export function groupModels(costs: Cost[]): ModelCost[] {
  const lines = costs.filter(({ token_type }) => token_type);
  return [
    ...Map.groupBy(lines, ({ workspace, provider, model, currency }) =>
      JSON.stringify([workspace, provider, model, currency]),
    ),
  ]
    .flatMap(([key, found]) => {
      const [first] = found;
      if (!first) return [];
      const { workspace, provider = "", model, currency } = first;
      const [output, input] = [true, false].map((is) =>
        tokensOf(found.filter(({ token_type }) => (token_type === "output") === is)),
      ) as [number, number];
      return [{ key, workspace, provider, model, currency, input, output, cost: totalOf(found).cost }];
    })
    .sort((a, b) => b.cost - a.cost || b.output - a.output);
}

const startOf = (month: string) => Date.parse(`${month}-01T00:00:00Z`);

/** The month that comes some months after another one, such as 2026-12. */
export function monthAfter(month: string, count: number): string {
  const date = new Date(startOf(month));
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}

/** How many times the elapsed part of the month fits in it. Undefined when it is over. */
export function paceOf(month: string, now: number): number | undefined {
  const [start, end] = [startOf(month), startOf(monthAfter(month, 1))];
  return now > start && now < end ? (end - start) / (now - start) : undefined;
}
