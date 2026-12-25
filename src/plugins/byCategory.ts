import type { PluginManifest } from "../api/types";

/** The plugins of each category. Those that give none come together. */
export function byCategory(manifests: PluginManifest[]): [category: string, plugins: PluginManifest[]][] {
  return [...Map.groupBy(manifests, ({ category }) => category ?? "other")];
}
