import type { CountryTraffic } from "../api/types";

/** Stands for the addresses whose country is not known. */
const UNKNOWN = "XX";

export interface CountryRequests {
  /** Absent when the country is not known. */
  code?: string;
  requests: number;
}

/** Requests of each country for a cluster, or for all of them, the largest first. */
export function requestsByCountry(items: CountryTraffic[], cluster?: string): CountryRequests[] {
  const totals = new Map<string, number>();
  for (const { country, requests, ...item } of items) {
    if (cluster && item.cluster !== cluster) continue;
    totals.set(country, (totals.get(country) ?? 0) + requests);
  }
  return [...totals]
    .map(([country, requests]) => ({ code: country === UNKNOWN ? undefined : country, requests }))
    .sort((a, b) => b.requests - a.requests);
}
