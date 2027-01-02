import { useEffect, useEffectEvent, useState } from "react";
import { useApi } from "../api/session";
import type { LiveFilter, LiveRequest } from "../api/types";

/** Delay between two readings. The control plane keeps the requests for 10 seconds. */
const PERIOD = 1000;
/** As many as a person can look through. */
const MOST = 200;

interface Live {
  /** The latest first. */
  requests: LiveRequest[];
  /** How many others passed meanwhile. */
  skipped: number;
  error?: Error;
}

const NOTHING: Live = { requests: [], skipped: 0 };

const accepts = (filter: LiveFilter) => (request: LiveRequest) =>
  (["cluster", "workspace", "service", "route"] as const).every(
    (field) => !filter[field] || filter[field] === request[field],
  );

/** Follows the requests that the gateways answer, until someone pauses. */
export function useLiveRequests(filter: LiveFilter) {
  const api = useApi();
  const [live, setLive] = useState(NOTHING);
  const [isPlaying, setPlaying] = useState(true);
  const key = JSON.stringify(filter);
  const read = useEffectEvent((after?: number) => api.liveRequests(filter, after));

  // biome-ignore lint/correctness/useExhaustiveDependencies: another filter starts again from now
  useEffect(() => {
    if (!isPlaying) return;
    let current = true;
    let timer: ReturnType<typeof setTimeout>;
    let after: number | undefined;
    async function follow() {
      // Nobody looks at a hidden tab: the gateways stop capturing.
      if (!document.hidden) {
        try {
          const page = await read(after);
          after = page.next;
          if (current) setLive((before) => add(before, page.items, page.skipped));
        } catch (error) {
          if (current) setLive((before) => ({ ...before, error: error as Error }));
        }
      }
      if (current) timer = setTimeout(follow, PERIOD);
    }
    follow();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [isPlaying, key]);

  return {
    ...live,
    requests: live.requests.filter(accepts(filter)),
    isPlaying,
    setPlaying,
    reset: () => setLive(NOTHING),
  };
}

function add({ requests, skipped }: Live, items: LiveRequest[], more: number): Live {
  return { requests: [...items.toReversed(), ...requests].slice(0, MOST), skipped: skipped + more };
}
