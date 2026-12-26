import { createContext, type ReactNode, useContext, useEffect, useMemo } from "react";
import { useApi } from "../api/session";
import type { Workspace } from "../api/types";
import { useResource } from "../api/useResource";
import { useRoute } from "../app/router";

const WORKSPACE_KEY = "soaig.workspace";

/** The control plane creates it, and never deletes it. */
export const DEFAULT_WORKSPACE = "default";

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
  const current = visited ?? lastVisited(workspaces);
  useEffect(() => localStorage.setItem(WORKSPACE_KEY, current), [current]);

  const value = useMemo(() => ({ workspaces, error, current, reload }), [workspaces, error, current, reload]);
  return <WorkspacesContext value={value}>{children}</WorkspacesContext>;
}

/** The last workspace visited, or another one when it is out of reach: deleted, or without a role in it. */
function lastVisited(workspaces?: Workspace[]): string {
  const last = localStorage.getItem(WORKSPACE_KEY) ?? DEFAULT_WORKSPACE;
  const names = workspaces?.map(({ name }) => name) ?? [last];
  return [last, DEFAULT_WORKSPACE].find((name) => names.includes(name)) ?? names[0] ?? DEFAULT_WORKSPACE;
}

export function useWorkspaces(): Workspaces {
  const workspaces = useContext(WorkspacesContext);
  if (!workspaces) throw new Error("useWorkspaces needs a WorkspacesProvider");
  return workspaces;
}

/** The hosts that a workspace serves. Nothing when it serves all the traffic, or while they are loading. */
export function useWorkspaceHosts(workspace: string): string[] | undefined {
  return useWorkspaces().workspaces?.find(({ name }) => name === workspace)?.hosts ?? undefined;
}

/** The plugins that a workspace may configure. Nothing when it may use all of them, or while they are loading. */
export function useWorkspacePlugins(workspace: string): string[] | undefined {
  return useWorkspaces().workspaces?.find(({ name }) => name === workspace)?.plugins ?? undefined;
}

/** Whether a workspace may configure a plugin. */
export function useIsAllowed(workspace: string, plugin: string): boolean {
  return useWorkspacePlugins(workspace)?.includes(plugin) ?? true;
}
