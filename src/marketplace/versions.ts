import type { InstalledPlugin, OfferedPlugin, OfferedVersion, PluginManifest } from "../api/types";

/** A plugin of the page: installed, offered by the marketplace, or both. */
export interface Entry {
  name: string;
  installed?: InstalledPlugin;
  offer?: OfferedPlugin;
}

/** The installed plugins stay there when the marketplace does not answer, or no longer has them. */
export function entriesOf(installed: InstalledPlugin[], offers: OfferedPlugin[]) {
  const isInstalled = new Set(installed.map(({ name }) => name));
  return {
    installed: installed.map((plugin): Entry => {
      return { name: plugin.name, installed: plugin, offer: offers.find(({ name }) => name === plugin.name) };
    }),
    available: offers
      .filter(({ name }) => !isInstalled.has(name))
      .map((offer): Entry => ({ name: offer.name, offer })),
  };
}

/** What presents a plugin: the marketplace knows nothing of one that was sent as a file. */
export const aboutOf = ({ installed, offer }: Entry, manifest?: PluginManifest) =>
  installed?.uploaded_by ? manifest : (offer ?? manifest);

export const usableVersions = (offer?: OfferedPlugin): OfferedVersion[] =>
  offer?.versions.filter(({ problem }) => !problem) ?? [];

/** The newest version that works here, when it is newer than the installed one. */
export function updateOf({ installed, offer }: Entry): string | undefined {
  const [newest] = usableVersions(offer);
  if (!installed || !offer || !newest) return undefined;
  const ranks = offer.versions.map(({ version }) => version);
  const current = ranks.indexOf(installed.version);
  return ranks.indexOf(newest.version) < current ? newest.version : undefined;
}

/** What is wrong with the installed version, such as a withdrawal, or why nothing can be installed. */
export function problemOf({ installed, offer }: Entry): string | undefined {
  if (installed) return offer?.versions.find(({ version }) => version === installed.version)?.problem;
  return usableVersions(offer).length === 0 ? offer?.versions[0]?.problem : undefined;
}
