import type { ObjectDocument, PluginManifest, StoredObject } from "../api/types";

/** The plugin that favors the clients with a key during an attack. */
export const UNDER_ATTACK = "under-attack";

export const HOUR = 3_600_000;
/** How long the mode may last, in milliseconds. */
export const DURATIONS = [HOUR / 4, HOUR, 4 * HOUR, 24 * HOUR];

/** The settings that this page reads or writes. The others keep their values. */
export interface AttackSettings {
  ends_at?: string;
  refuse?: boolean;
  requests?: number;
  connections?: number;
  total?: number;
}

export const settingsOf = (plugin?: StoredObject) => (plugin?.config ?? {}) as AttackSettings;

/** Whether the gateways apply it now. They stop at `ends_at`, and the plugin stays there. */
export function isActive({ plugin, enabled, config }: StoredObject): boolean {
  const { ends_at } = (config ?? {}) as AttackSettings;
  return plugin === UNDER_ATTACK && enabled !== false && !(ends_at && Date.parse(ends_at) <= Date.now());
}

/** The one that covers a whole workspace, active or not. */
export function modeOf(plugins: StoredObject[], workspace: string): StoredObject | undefined {
  return plugins.find(
    (candidate) =>
      candidate.plugin === UNDER_ATTACK &&
      candidate.workspace === workspace &&
      !candidate.route &&
      !candidate.service,
  );
}

/** What applies to a client without a key: the settings, or the defaults of the plugin. */
export function limitsOf(manifest: PluginManifest, plugin?: StoredObject) {
  const settings = settingsOf(plugin);
  const limit = (name: "requests" | "connections" | "total") =>
    settings[name] ?? Number(manifest.schema.properties?.[name]?.default);
  return { requests: limit("requests"), connections: limit("connections"), total: limit("total") };
}

/** The fields that start the mode, or start it again with its other settings. */
export function starting(
  plugin: StoredObject | undefined,
  duration: number,
  refuse: boolean,
): ObjectDocument {
  const ends_at = new Date(Date.now() + duration).toISOString();
  return { enabled: true, config: { ...settingsOf(plugin), ends_at, refuse } };
}
