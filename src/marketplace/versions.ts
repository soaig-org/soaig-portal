import type { InstalledPlugin, OfferedPlugin, OfferedVersion, PluginManifest } from "../api/types";

/** A plugin of the page: on the gateways, offered by the marketplace, or both. */
export interface Entry {
  name: string;
  installed?: InstalledPlugin;
  offer?: OfferedPlugin;
  /** What the gateways have, from their image or from the control plane. */
  manifest?: PluginManifest;
}

/**
 * The plugins of the gateways stay there when the marketplace does not answer, or no longer has
 * them. Those of the image count as installed: nobody has to install them.
 */
export function entriesOf(
  installed: InstalledPlugin[],
  offers: OfferedPlugin[],
  manifests: PluginManifest[],
) {
  const named = <T extends { name: string }>(items: T[]) => new Map(items.map((item) => [item.name, item]));
  const [added, offered, present] = [named(installed), named(offers), named(manifests)];
  const entry = (name: string): Entry => ({
    name,
    installed: added.get(name),
    offer: offered.get(name),
    manifest: present.get(name),
  });
  const onGateways = new Set([...added.keys(), ...present.keys()]);
  return {
    installed: [...onGateways].sort().map(entry),
    available: [...offered.keys()].filter((name) => !onGateways.has(name)).map(entry),
  };
}

/** What presents a plugin: the marketplace knows nothing of one that was sent as a file. */
export const aboutOf = ({ installed, offer, manifest }: Entry) =>
  installed?.uploaded_by ? manifest : (offer ?? manifest);

/** The version that the gateways run. */
export const currentOf = ({ installed, manifest }: Entry) => installed?.version ?? manifest?.version;

export const usableVersions = (offer?: OfferedPlugin): OfferedVersion[] =>
  offer?.versions.filter(({ problem }) => !problem) ?? [];

/** The version that the page shows: the current one, or else the one to install. */
export const shownOf = (entry: Entry) =>
  currentOf(entry) ?? (usableVersions(entry.offer)[0] ?? entry.offer?.versions[0])?.version;

/** The newest version that works here, when it is newer than the current one. */
export function updateOf(entry: Entry): string | undefined {
  const { offer } = entry;
  const [newest] = usableVersions(offer);
  const version = currentOf(entry);
  if (!version || !offer || !newest) return undefined;
  const ranks = offer.versions.map(({ version }) => version);
  return ranks.indexOf(newest.version) < ranks.indexOf(version) ? newest.version : undefined;
}

/** What is wrong with the current version, such as a withdrawal, or why nothing can be installed. */
export function problemOf(entry: Entry): string | undefined {
  const { offer } = entry;
  const current = currentOf(entry);
  if (current) return offer?.versions.find(({ version }) => version === current)?.problem;
  return usableVersions(offer).length === 0 ? offer?.versions[0]?.problem : undefined;
}

/** Where the code of a plugin is: of the version that runs here, or else of the one to install. */
export function sourceOf(entry: Entry): string | undefined {
  const { installed, offer, manifest } = entry;
  // The marketplace may have another plugin with the name of one that was sent as a file.
  const offered = installed?.uploaded_by ? undefined : offer;
  const shown = shownOf(entry);
  const address =
    offered?.versions.find(({ version }) => version === shown)?.source ??
    manifest?.source ??
    offered?.repository ??
    installed?.repository;
  // Its author may have written this address: no other scheme may run in the portal.
  return address?.startsWith("https://") ? address : undefined;
}
