import { createContext, type ReactNode, useContext, useMemo } from "react";
import { useApi } from "../api/session";
import type { InstalledPlugin } from "../api/types";
import { useResource } from "../api/useResource";

interface UploadedPlugins {
  /** By name. Empty while they are loading. */
  uploaded: Map<string, InstalledPlugin>;
  reload(): void;
}

const UploadedPluginsContext = createContext<UploadedPlugins>({ uploaded: new Map(), reload() {} });

/** Knows the plugins that an administrator sent as a file: every page marks them. */
export function UploadedPluginsProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const { data, reload } = useResource("uploaded", () => api.installedPlugins());
  const value = useMemo(() => {
    const sent = data?.filter(({ uploaded_by }) => uploaded_by) ?? [];
    return { uploaded: new Map(sent.map((plugin) => [plugin.name, plugin])), reload };
  }, [data, reload]);
  return <UploadedPluginsContext value={value}>{children}</UploadedPluginsContext>;
}

export const useUploadedPlugins = () => useContext(UploadedPluginsContext);
