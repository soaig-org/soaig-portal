import { useApi } from "../api/session";
import type { Kind } from "../api/types";
import { useResource } from "../api/useResource";
import { useFleet } from "../fleet/FleetProvider";

const NONE: string[] = [];

/** Names of the services that are off. Only the lists of routes need them: such a service stops its routes. */
export function useDisabledServices(workspace: string, kind: Kind): string[] {
  const api = useApi();
  const { gateways } = useFleet();
  const { data = NONE } = useResource(`${workspace}/${kind}/${gateways?.snapshot_version}`, async () => {
    if (kind !== "routes") return NONE;
    const services = await api.list(workspace, "services");
    return services.filter(({ enabled }) => enabled === false).map(({ name }) => name);
  });
  return data;
}
