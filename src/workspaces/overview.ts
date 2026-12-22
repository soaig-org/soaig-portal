import { describeInfrastructure, type Service, type Sources } from "../infrastructure/infrastructure";

/** The most urgent first. */
const STATES = ["unserved", "error", "degraded", "ok", "idle", "empty"] as const;

export type WorkspaceState = (typeof STATES)[number];

export interface WorkspaceOverview {
  name: string;
  /** Absent when the activity is not known. */
  state?: WorkspaceState;
  /** Services that answer with errors, or whose targets are down. */
  failing: number;
  services: number;
  gateways: { online: number; total: number };
  /** What the gateways saw in the last two minutes. Absent when it is not known. */
  traffic?: { requests: number; errors: number; consumers: number };
}

/** Sums up each workspace in one line. cluster only keeps the ones that it serves. */
export function overviewOf(sources: Sources, cluster?: string): WorkspaceOverview[] {
  const { clusters, workspaces, consumers } = describeInfrastructure(sources);
  const served = clusters.find(({ name }) => name === cluster)?.workspaces ?? [];
  return workspaces
    .filter(({ name }) => !cluster || served.includes(name))
    .map(({ name, services }) => {
      const gateways = clusters.filter((group) => group.workspaces.includes(name)).flatMap((g) => g.gateways);
      const online = gateways.filter(({ state }) => state !== "offline").length;
      const sum = (field: "requests" | "errors") =>
        services.reduce((total, { activity }) => total + (activity?.[field] ?? 0), 0);
      return {
        name,
        state: stateOf(services, online, sources.activity !== undefined),
        failing: services.filter(isFailing).length,
        services: services.length,
        gateways: { online, total: gateways.length },
        traffic: sources.activity && {
          requests: sum("requests"),
          errors: sum("errors"),
          consumers: consumers.filter(({ workspace }) => workspace === name).length,
        },
      };
    })
    .sort((a, b) => urgencyOf(a) - urgencyOf(b));
}

const isFailing = ({ activity }: Service) => activity !== undefined && activity.state !== "ok";

const urgencyOf = ({ state }: WorkspaceOverview) => (state ? STATES.indexOf(state) : STATES.length);

/** The one of its service in the worst state. */
function stateOf(services: Service[], online: number, known: boolean): WorkspaceState | undefined {
  if (services.length === 0) return "empty";
  if (online === 0) return "unserved";
  if (!known) return undefined;
  const states = services.map(({ activity }) => activity?.state ?? "idle");
  return STATES.find((state) => states.some((other) => other === state));
}
