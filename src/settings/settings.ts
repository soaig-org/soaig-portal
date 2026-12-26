import type { GatewayList, Setting, Settings } from "../api/types";

/** What stands for a secret that is set. */
const HIDDEN = "(hidden)";

const valuesOf = (settings: Setting[]) =>
  Object.fromEntries(
    settings.map(({ name, value, changed, hidden }) => [name, hidden && changed ? HIDDEN : (value ?? null)]),
  );

/** Every setting as JSON, for a file or for someone who helps. The Admin API never gives the secrets. */
export function toJson({ control_plane, gateways }: Settings, fleet?: GatewayList): string {
  const versions = new Map(fleet?.items.map(({ name, agent_version }) => [name, agent_version]));
  const document = {
    control_plane: { version: fleet?.control_plane_version, settings: valuesOf(control_plane) },
    gateways: gateways.map(({ name, cluster, settings }) => ({
      name,
      cluster,
      version: versions.get(name),
      settings: settings && valuesOf(settings),
    })),
  };
  return JSON.stringify(document, null, 2);
}
