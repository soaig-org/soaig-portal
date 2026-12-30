import { useEffect } from "react";
import { useFleet } from "./FleetProvider";

/** Reads again what comes from the reports of the gateways, as often as they send them. */
export function useReports(reload: () => void, isNeeded = true) {
  const { period } = useFleet();
  useEffect(() => {
    if (!isNeeded) return;
    const timer = setInterval(reload, period);
    return () => clearInterval(timer);
  }, [reload, period, isNeeded]);
}
