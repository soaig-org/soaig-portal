import type { PluginManifest } from "../api/types";

const PROTECTIONS = ["authentication", "authorization", "security"];

/**
 * Whether a plugin decides who may call an API: without it, the API may be open to everyone.
 * One that is not known, or not yet, may be such a plugin.
 */
export const isProtection = (manifest?: PluginManifest) =>
  !manifest || PROTECTIONS.includes(manifest.category ?? "");

/** The plugins of each category. Those that give none come together. */
export function byCategory(manifests: PluginManifest[]): [category: string, plugins: PluginManifest[]][] {
  return [...Map.groupBy(manifests, ({ category }) => category ?? "other")];
}
