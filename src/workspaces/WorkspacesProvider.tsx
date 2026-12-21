import { createContext, type ReactNode, useContext, useEffect, useMemo } from "react";
import { useApi } from "../api/session";
import type { Workspace } from "../api/types";
import { useResource } from "../api/useResource";
import { useRoute } from "../app/router";

const WORKSPACE_KEY = "soaig.workspace";

interface Workspaces {
  /** Absent until they are loaded. */
  workspaces?: Workspace[];
  error?: Error;
  /** The one of the address, or the last one visited. */
  current: string;
  reload(): void;
}

const WorkspacesContext = createContext<Workspaces | null>(null);

export function WorkspacesProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const route = useRoute();
  const { data: workspaces, error, reload } = useResource("workspaces", () => api.workspaces());

  const visited = "workspace" in route ? route.workspace : undefined;
  const current = visited ?? localStorage.getItem(WORKSPACE_KEY) ?? "default";
  useEffect(() => localStorage.setItem(WORKSPACE_KEY, current), [current]);

  const value = useMemo(() => ({ workspaces, error, current, reload }), [workspaces, error, current, reload]);
  return <WorkspacesContext value={value}>{children}</WorkspacesContext>;
}

export function useWorkspaces(): Workspaces {
  const workspaces = useContext(WorkspacesContext);
  if (!workspaces) throw new Error("useWorkspaces needs a WorkspacesProvider");
  return workspaces;
}
