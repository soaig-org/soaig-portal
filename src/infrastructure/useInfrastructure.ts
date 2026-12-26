import { useEffect } from "react";
import { useApi } from "../api/session";
import { useResource } from "../api/useResource";
import { useFleet } from "../fleet/FleetProvider";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import type { Sources } from "./infrastructure";

const PERIOD = 5_000;

/** Follows what is deployed and its activity, while the page is open. */
export function useInfrastructure(): { sources?: Sources; error?: Error } {
  const api = useApi();
  const { gateways, error: fleetError } = useFleet();
  const { workspaces, error: workspacesError } = useWorkspaces();
  const names = workspaces?.map(({ name }) => name);

  const activity = useResource("activity", () => api.activity());
  const { reload: reloadActivity } = activity;
  useEffect(() => {
    const timer = setInterval(reloadActivity, PERIOD);
    return () => clearInterval(timer);
  }, [reloadActivity]);

  const objects = useResource(`objects of ${names?.join()}`, async () => {
    const servicesOf = async (name: string) => {
      const [created, provided] = await Promise.all([api.list(name, "services"), api.provided(name)]);
      return [name, [...created, ...provided.services].map((service) => service.name)] as const;
    };
    const [clusters, services] = await Promise.all([
      api.clusters(),
      Promise.all((names ?? []).map(servicesOf)),
    ]);
    return { clusters, services: Object.fromEntries(services) satisfies Sources["services"] };
  });
  // Any change of the configuration gives a new version. A cluster may also appear with its gateway.
  const { reload: reloadObjects } = objects;
  const version = gateways?.snapshot_version;
  const seen = [...new Set(gateways?.items.map(({ cluster }) => cluster))].join();
  // biome-ignore lint/correctness/useExhaustiveDependencies: they only trigger a reload
  useEffect(reloadObjects, [version, seen, reloadObjects]);

  const error = fleetError ?? workspacesError ?? objects.error ?? activity.error;
  if (!gateways || !names || !objects.data) return { error };
  return { sources: { gateways: gateways.items, ...objects.data, activity: activity.data }, error };
}
