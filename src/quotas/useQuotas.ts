import { useEffect } from "react";
import { useApi } from "../api/session";
import type { StoredObject, TokenBudget } from "../api/types";
import { useResource } from "../api/useResource";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { TOKEN_BUDGET } from "./quotas";

// The gateways report every 10 seconds.
const PERIOD = 10_000;

interface Quotas {
  budgets?: TokenBudget[];
  /** The plugins that set them, in every workspace that the user reads. */
  plugins?: StoredObject[];
  error?: Error;
}

/** Follows what the consumers use of their tokens, while the page is open. */
export function useQuotas(): Quotas {
  const api = useApi();
  const { workspaces, error: workspacesError } = useWorkspaces();
  const names = workspaces?.map(({ name }) => name) ?? [];

  const budgets = useResource("token budgets", () => api.tokenBudgets());
  const { reload } = budgets;
  useEffect(() => {
    const timer = setInterval(reload, PERIOD);
    return () => clearInterval(timer);
  }, [reload]);

  const plugins = useResource(`plugins of ${names.join()}`, async () => {
    const found = await Promise.all(names.map((name) => api.list(name, "plugins")));
    return found.flat().filter(({ plugin }) => plugin === TOKEN_BUDGET);
  });

  return {
    budgets: budgets.data,
    plugins: workspaces && plugins.data,
    error: workspacesError ?? budgets.error ?? plugins.error,
  };
}
