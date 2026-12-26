import type { Cluster, Settings } from "../api/types";

const VARIABLE = "SOAIG_PLUGINS";

/** What the gateways do of a plugin that nobody certified. */
export interface Acceptance {
  accepting: string[];
  refusing: string[];
  /** The setting that a gateway that refuses it needs. */
  setting: string;
}

/** Sorts the gateways that serve one of the workspaces. Null stands for all the workspaces. */
export function acceptanceOf(
  { gateways }: Settings,
  clusters: Cluster[],
  workspaces: string[] | null,
): Acceptance {
  const serves = (cluster?: string) => {
    const served = cluster && clusters.find(({ name }) => name === cluster)?.workspaces;
    return !served || (workspaces ? workspaces.some((name) => served.includes(name)) : served.length > 0);
  };
  const allowed = gateways
    .filter(({ cluster }) => workspaces?.length !== 0 && serves(cluster))
    .map(({ name, settings }) => {
      const setting = settings?.find((candidate) => candidate.name === VARIABLE);
      return { name, value: setting?.value ?? setting?.default ?? "bundled,installed" };
    });
  const accepts = ({ value }: { value: string }) => value.split(/[\s,]+/).includes("uploaded");
  const refusing = allowed.filter((gateway) => !accepts(gateway));
  return {
    accepting: allowed.filter(accepts).map(({ name }) => name),
    refusing: refusing.map(({ name }) => name),
    setting: `${VARIABLE}=${refusing[0]?.value},uploaded`,
  };
}
