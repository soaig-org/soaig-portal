import type { Gateway, GatewayList, GatewayStatus } from "../api/types";

/** Requests per second of a gateway, or of all of them. */
export interface Rate {
  total: number;
  /** Answers with a 5xx status. */
  errors: number;
}

interface GatewayRate extends Rate {
  cluster?: string;
}

export interface TrafficPoint {
  at: number;
  fleet: Rate;
  gateways: Record<string, GatewayRate>;
}

/** What the portal has seen of the traffic since it was opened. */
export interface Traffic {
  points: TrafficPoint[];
  /** Last report used for each gateway. */
  reports: Record<string, Report>;
}

interface Report {
  seenAt: number;
  startedAt?: number;
  total: number;
  errors: number;
  rate?: Rate;
}

export const NO_TRAFFIC: Traffic = { points: [], reports: {} };

const HISTORY = 60 * 60 * 1000;
// Gateways report every 10 seconds. An acknowledgement comes in between, with the counters of the
// report before it: using it would show a gap that did not happen.
const SHORTEST_INTERVAL = 9_000;

/** Adds what the Admin API just answered. Counters only grow, so rates come from two reports. */
export function recordTraffic(traffic: Traffic, { items }: GatewayList, now: number): Traffic {
  const reports: Record<string, Report> = {};
  const gateways: Record<string, GatewayRate> = {};
  for (const gateway of items) {
    const report = nextReport(traffic.reports[gateway.name], gateway);
    if (!report) continue;
    reports[gateway.name] = report;
    if (report.rate && gateway.state !== "offline") {
      gateways[gateway.name] = { ...report.rate, cluster: gateway.cluster };
    }
  }
  const rates = Object.values(gateways);
  if (rates.length === 0) return { points: traffic.points, reports };
  const point = { at: now, gateways, fleet: sum(rates) };
  return { points: [...traffic.points.filter(({ at }) => at > now - HISTORY), point], reports };
}

function nextReport(last: Report | undefined, { status, last_seen_at }: Gateway): Report | undefined {
  if (!status?.requests) return last;
  const seenAt = Date.parse(last_seen_at);
  if (last && seenAt - last.seenAt < SHORTEST_INTERVAL) return last;

  const report: Report = {
    seenAt,
    startedAt: status.started_at,
    total: totalRequests(status),
    errors: status.requests["5xx"],
  };
  // Counters start again from zero with the gateway.
  if (last && last.startedAt === report.startedAt) {
    const seconds = (seenAt - last.seenAt) / 1000;
    report.rate = {
      total: (report.total - last.total) / seconds,
      errors: (report.errors - last.errors) / seconds,
    };
  }
  return report;
}

const sum = (rates: Rate[]): Rate => ({
  total: rates.reduce((total, rate) => total + rate.total, 0),
  errors: rates.reduce((errors, rate) => errors + rate.errors, 0),
});

/** The traffic of one cluster, also from the gateways that have left since, or of the fleet. */
export function rateOf({ fleet, gateways }: TrafficPoint, cluster?: string): Rate {
  return cluster ? sum(Object.values(gateways).filter((rate) => rate.cluster === cluster)) : fleet;
}

/** Requests since the start of the gateway. */
export function totalRequests(status: GatewayStatus): number {
  return Object.values(status.requests ?? {}).reduce((total, count) => total + count, 0);
}
