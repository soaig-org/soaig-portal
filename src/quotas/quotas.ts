import type { TokenBudget } from "../api/types";

/** The plugin that gives tokens to the consumers. */
export const TOKEN_BUDGET = "token-budget";

/** Part of a quota from which it is nearly used up. */
export const NEARLY = 0.8;

export type QuotaState = "used-up" | "nearly" | "fine";

export const shareOf = ({ used, limit }: TokenBudget) => used / limit;

export function stateOf(budget: TokenBudget): QuotaState {
  if (budget.remaining <= 0) return "used-up";
  return shareOf(budget) >= NEARLY ? "nearly" : "fine";
}

/** The quotas of a workspace, or of every one of them, the closest to their limit first. */
export function quotasOf(budgets: TokenBudget[], workspace?: string): TokenBudget[] {
  return budgets
    .filter((budget) => !workspace || budget.workspace === workspace)
    .sort((a, b) => shareOf(b) - shareOf(a));
}

export function countConsumers(budgets: TokenBudget[]): number {
  return new Set(budgets.map(({ workspace, consumer }) => JSON.stringify([workspace, consumer]))).size;
}
