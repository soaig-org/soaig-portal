import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useApi } from "../api/session";
import type { GatewayList } from "../api/types";
import { NO_TRAFFIC, recordTraffic, reportPeriod, type Traffic } from "./traffic";

const LONGEST_PERIOD = 5_000;

interface Fleet {
  /** Absent until the first answer. */
  gateways?: GatewayList;
  traffic: Traffic;
  /** Milliseconds between two readings of the reports: the pace of the fastest gateway. */
  period: number;
  /** Why the last answer is missing. The previous one stays available. */
  error?: Error;
  /** Asks again now, for instance after a change of configuration. */
  refresh(): void;
}

const FleetContext = createContext<Fleet | null>(null);

function periodOf(gateways?: GatewayList): number {
  const online = gateways?.items.filter(({ state }) => state !== "offline") ?? [];
  return Math.min(LONGEST_PERIOD, ...online.map(reportPeriod));
}

/** Follows the gateways while the portal is open, on every page: the traffic has no gap. */
export function FleetProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const [state, setState] = useState<Omit<Fleet, "period" | "refresh">>({ traffic: NO_TRAFFIC });

  const refresh = useCallback(async () => {
    try {
      const gateways = await api.gateways();
      setState(({ traffic }) => ({ gateways, traffic: recordTraffic(traffic, gateways, Date.now()) }));
    } catch (error) {
      setState((last) => ({ ...last, error: error as Error }));
    }
  }, [api]);

  const period = periodOf(state.gateways);
  useEffect(() => {
    refresh();
  }, [refresh]);
  useEffect(() => {
    const timer = setInterval(refresh, period);
    return () => clearInterval(timer);
  }, [refresh, period]);

  const fleet = useMemo(() => ({ ...state, period, refresh }), [state, period, refresh]);
  return <FleetContext value={fleet}>{children}</FleetContext>;
}

export function useFleet(): Fleet {
  const fleet = useContext(FleetContext);
  if (!fleet) throw new Error("useFleet needs a FleetProvider");
  return fleet;
}
