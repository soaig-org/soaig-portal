import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useApi } from "../api/session";
import type { GatewayList } from "../api/types";
import { NO_TRAFFIC, recordTraffic, type Traffic } from "./traffic";

const PERIOD = 5_000;

interface Fleet {
  /** Absent until the first answer. */
  gateways?: GatewayList;
  traffic: Traffic;
  /** Why the last answer is missing. The previous one stays available. */
  error?: Error;
  /** Asks again now, for instance after a change of configuration. */
  refresh(): void;
}

const FleetContext = createContext<Fleet | null>(null);

/** Follows the gateways while the portal is open, on every page: the traffic has no gap. */
export function FleetProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const [state, setState] = useState<Omit<Fleet, "refresh">>({ traffic: NO_TRAFFIC });

  const refresh = useCallback(async () => {
    try {
      const gateways = await api.gateways();
      setState(({ traffic }) => ({ gateways, traffic: recordTraffic(traffic, gateways, Date.now()) }));
    } catch (error) {
      setState((last) => ({ ...last, error: error as Error }));
    }
  }, [api]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, PERIOD);
    return () => clearInterval(timer);
  }, [refresh]);

  const fleet = useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return <FleetContext value={fleet}>{children}</FleetContext>;
}

export function useFleet(): Fleet {
  const fleet = useContext(FleetContext);
  if (!fleet) throw new Error("useFleet needs a FleetProvider");
  return fleet;
}
