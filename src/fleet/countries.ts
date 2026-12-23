import type { CountryTraffic } from "../api/types";

export interface CountryRequests {
  /** Two letters, XX when the country is not known. */
  code: string;
  requests: number;
}

/** Requests of each country for a cluster, or for all of them, the largest first. */
export function requestsByCountry(items: CountryTraffic[], cluster?: string): CountryRequests[] {
  const totals = new Map<string, number>();
  for (const { country, requests, ...item } of items) {
    if (cluster && item.cluster !== cluster) continue;
    totals.set(country, (totals.get(country) ?? 0) + requests);
  }
  return [...totals].map(([code, requests]) => ({ code, requests })).sort((a, b) => b.requests - a.requests);
}
