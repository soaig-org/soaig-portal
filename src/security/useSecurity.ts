import { useEffect } from "react";
import { useApi } from "../api/session";
import type { Ban, Findings, PluginManifest, StoredObject } from "../api/types";
import { useResource } from "../api/useResource";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { BAN, WAF } from "./security";

// The gateways report every 10 seconds.
const PERIOD = 10_000;

interface Security {
  findings?: Findings;
  bans?: Ban[];
  /** The plugins that look for attacks or ban addresses, in every workspace that the user reads. */
  plugins?: StoredObject[];
  manifest?: PluginManifest;
  error?: Error;
  /** Reads the plugins again, after a change. */
  reload(): void;
  reloadBans(): void;
}

/** Follows what the gateways found suspicious, while the page is open. */
export function useSecurity(): Security {
  const api = useApi();
  const { workspaces, error: workspacesError } = useWorkspaces();
  const names = workspaces?.map(({ name }) => name) ?? [];

  const findings = useResource("findings", () => api.findings());
  const bans = useResource("bans", () => api.bans());
  const { reload: reloadFindings } = findings;
  const { reload: reloadBans } = bans;
  useEffect(() => {
    const timer = setInterval(() => {
      reloadFindings();
      reloadBans();
    }, PERIOD);
    return () => clearInterval(timer);
  }, [reloadFindings, reloadBans]);

  const settings = useResource(`plugins of ${names.join()}`, async () => {
    const [manifests, ...plugins] = await Promise.all([
      api.pluginManifests(),
      ...names.map((name) => api.list(name, "plugins")),
    ]);
    return {
      manifest: manifests.find(({ name }) => name === WAF),
      plugins: plugins.flat().filter(({ plugin }) => plugin === WAF || plugin === BAN),
    };
  });

  return {
    findings: findings.data,
    bans: bans.data,
    ...(workspaces && settings.data),
    error: workspacesError ?? findings.error ?? bans.error ?? settings.error,
    reload: settings.reload,
    reloadBans,
  };
}
