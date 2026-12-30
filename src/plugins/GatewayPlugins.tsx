import { createContext, type ReactNode, useContext, useMemo } from "react";
import { useApi } from "../api/session";
import type { InstalledPlugin } from "../api/types";
import { useResource } from "../api/useResource";

interface GatewayPlugins {
  /** Those that an administrator sent as a file, by name: every page marks them. Empty while they load. */
  uploaded: Map<string, InstalledPlugin>;
  /** Those that a configuration uses and that nothing brings any more. */
  missing: string[];
  /** The SVG images of those that have one, by name. Absent until they are known. */
  logos?: Map<string, string>;
  /** Tells whether the gateways have it, in their image or from the control plane. True until it is known. */
  has(plugin: string): boolean;
  reload(): void;
}

const GatewayPluginsContext = createContext<GatewayPlugins>({
  uploaded: new Map(),
  missing: [],
  has: () => true,
  reload() {},
});

/** Knows which plugins the gateways have, for every page. */
export function GatewayPluginsProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const { data: installed, reload: reloadInstalled } = useResource("gateway-plugins", () =>
    api.installedPlugins(),
  );
  const { data: manifests, reload: reloadManifests } = useResource("gateway-manifests", () =>
    api.pluginManifests(),
  );
  const value = useMemo(() => {
    const sent = installed?.items.filter(({ uploaded_by }) => uploaded_by) ?? [];
    return {
      uploaded: new Map(sent.map((plugin) => [plugin.name, plugin])),
      missing: installed?.missing ?? [],
      logos: manifests && new Map(manifests.flatMap(({ name, logo }) => (logo ? [[name, logo]] : []))),
      has: (plugin: string) => manifests?.some(({ name }) => name === plugin) ?? true,
      reload() {
        reloadInstalled();
        reloadManifests();
      },
    };
  }, [installed, manifests, reloadInstalled, reloadManifests]);
  return <GatewayPluginsContext value={value}>{children}</GatewayPluginsContext>;
}

export const useGatewayPlugins = () => useContext(GatewayPluginsContext);
