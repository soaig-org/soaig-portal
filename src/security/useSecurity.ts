import { useEffect } from "react";
import { useApi } from "../api/session";
import type { Findings, PluginManifest, StoredObject } from "../api/types";
import { useResource } from "../api/useResource";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { WAF } from "./security";

// The gateways report every 10 seconds.
const PERIOD = 10_000;

interface Security {
  findings?: Findings;
  /** The plugins that look for attacks, in every workspace that the user reads. */
  plugins?: StoredObject[];
  manifest?: PluginManifest;
  error?: Error;
  /** Reads the plugins again, after a change. */
  reload(): void;
}

/** Follows what the gateways found suspicious, while the page is open. */
export function useSecurity(): Security {
  const api = useApi();
  const { workspaces, error: workspacesError } = useWorkspaces();
  const names = workspaces?.map(({ name }) => name) ?? [];

  const findings = useResource("findings", () => api.findings());
  const { reload: reloadFindings } = findings;
  useEffect(() => {
    const timer = setInterval(reloadFindings, PERIOD);
    return () => clearInterval(timer);
  }, [reloadFindings]);

  const settings = useResource(`plugins of ${names.join()}`, async () => {
    const [manifests, ...plugins] = await Promise.all([
      api.pluginManifests(),
      ...names.map((name) => api.list(name, "plugins")),
    ]);
    return {
      manifest: manifests.find(({ name }) => name === WAF),
      plugins: plugins.flat().filter(({ plugin }) => plugin === WAF),
    };
  });

  return {
    findings: findings.data,
    ...(workspaces && settings.data),
    error: workspacesError ?? findings.error ?? settings.error,
    reload: settings.reload,
  };
}
