import { useEffect } from "react";
import { useApi } from "../api/session";
import type { Kind, ServiceActivity } from "../api/types";
import { useResource } from "../api/useResource";

const PERIOD = 5_000;

/** Follows what the gateways say of the services of a workspace. Only the lists of services need it. */
export function useServiceActivity(workspace: string, kind: Kind): ServiceActivity[] | undefined {
  const api = useApi();
  const isNeeded = kind === "services";
  const { data, reload } = useResource(`activity for ${kind}`, async () =>
    isNeeded ? (await api.activity()).services : undefined,
  );
  useEffect(() => {
    if (!isNeeded) return;
    const timer = setInterval(reload, PERIOD);
    return () => clearInterval(timer);
  }, [isNeeded, reload]);
  return data?.filter((service) => service.workspace === workspace);
}
