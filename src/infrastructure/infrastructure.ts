import type { Activity, Cluster, ConsumerActivity, Gateway, ServiceActivity } from "../api/types";

export interface Service {
  name: string;
  /** Absent when nothing is known: no recent request, no health check. */
  activity?: ServiceActivity;
}

export interface WorkspaceGroup {
  name: string;
  services: Service[];
}

export interface ClusterGroup {
  /** Absent for the gateways that receive every workspace. */
  name?: string;
  gateways: Gateway[];
  workspaces: string[];
}

/** What is deployed, from the control plane to the consumers. */
export interface Infrastructure {
  clusters: ClusterGroup[];
  workspaces: WorkspaceGroup[];
  consumers: ConsumerActivity[];
}

export interface Sources {
  gateways: Gateway[];
  clusters: Cluster[];
  /** Names of the services, by workspace. */
  services: Record<string, string[]>;
  activity?: Activity;
}

const URGENCY = ["error", "degraded", "ok", undefined];

/** Joins what the Admin API says. only keeps one workspace, and what surrounds it. */
export function describeInfrastructure(sources: Sources, only?: string): Infrastructure {
  const { gateways, clusters, services, activity } = sources;
  const kept = (workspace: string) => !only || workspace === only;
  const workspaces = Object.keys(services).filter(kept);
  const alone = gateways.filter(({ cluster }) => !cluster);

  const groups: ClusterGroup[] = clusters
    .map(({ name, workspaces }) => ({
      name,
      gateways: gateways.filter(({ cluster }) => cluster === name),
      workspaces: workspaces.filter(kept),
    }))
    .filter((group) => !only || group.workspaces.length > 0);
  if (alone.length > 0) groups.push({ gateways: alone, workspaces });

  return {
    clusters: groups,
    workspaces: workspaces.map((name) => ({ name, services: servicesOf(name, sources) })),
    consumers: (activity?.consumers ?? [])
      .filter(({ workspace }) => kept(workspace))
      .sort((a, b) => b.last_seen_at.localeCompare(a.last_seen_at)),
  };
}

/** The ones that need attention come first: a long list is cut. */
function servicesOf(workspace: string, { services, activity }: Sources): Service[] {
  const known = new Map(
    activity?.services.filter((s) => s.workspace === workspace).map((service) => [service.name, service]),
  );
  return (services[workspace] ?? [])
    .map((name) => ({ name, activity: known.get(name) }))
    .sort((a, b) => URGENCY.indexOf(a.activity?.state) - URGENCY.indexOf(b.activity?.state));
}
