import type {
  Ban,
  FindingCount,
  FindingName,
  FindingRule,
  Findings,
  PluginManifest,
  StoredObject,
} from "../api/types";

/** The plugin that finds attacks. */
export const WAF = "waf";
/** The plugin that refuses for a while the addresses that attack. */
export const BAN = "ban";
/** The plugins that refuse the requests of an address over its limit. */
const LIMITS = ["rate-limiting", "connection-limiting"];

const HOURS = 24;
const HOUR = 3_600_000;
/** The engine of the plugin cuts the names of the fields there. */
const LONGEST_FIELD = 100;

/** Requests that look like attacks, by what happened to them. */
export interface Outcome {
  passed: number;
  refused: number;
}

export interface Hour extends Outcome {
  at: number;
}

/** An alert is a request that looks like an attack, let through or refused. */
export interface AlertCounts extends Outcome {
  notInspected: number;
}

export interface RouteSummary extends AlertCounts {
  workspace: string;
  route: string;
}

export interface WorkspaceSummary extends AlertCounts {
  workspace: string;
  routes: RouteSummary[];
}

/** A rule to ignore, as the plugin stores it. Without field, it is ignored everywhere. */
export interface RuleException {
  rule: number;
  field?: string;
}

/** What came from a country, and the addresses banned there. */
export interface CountryAttacks extends Outcome {
  code: string;
  requests: number;
  banned: number;
}

const SUSPICIOUS: FindingName[] = ["attack", "unreadable"];
const UNSEEN: FindingName[] = ["banned", "under_attack"];

function keep(
  { since, counts, countries, rules, requests }: Findings,
  kept: (item: { workspace: string; route: string }) => boolean,
): Findings {
  return {
    since,
    counts: counts.filter(kept),
    countries: countries.filter(kept),
    rules: rules.filter(kept),
    requests: requests.filter(kept),
  };
}

/** What concerns a workspace, or every one of them. */
export function inWorkspace(findings: Findings, workspace?: string): Findings {
  return workspace ? keep(findings, (item) => item.workspace === workspace) : findings;
}

/** What concerns one route. */
export function onRoute(findings: Findings, workspace: string, route: string): Findings {
  return keep(findings, (item) => item.workspace === workspace && item.route === route);
}

/** What came from a country. The gateways only keep the last requests of each route. */
export function fromCountry({ countries, requests }: Findings, code: string) {
  const kept = ({ country }: { country?: string }) => country === code;
  return { counts: countries.filter(kept), requests: requests.filter(kept) };
}

/** The countries, the ones that attack the most first. */
export function countriesOf({ countries }: Findings, bans: Ban[]): CountryAttacks[] {
  const known = new Map<string, CountryAttacks>();
  const find = (code: string) => {
    const country = known.get(code) ?? { code, requests: 0, passed: 0, refused: 0, banned: 0 };
    known.set(code, country);
    return country;
  };
  for (const { country, finding, refused, requests } of countries) {
    if (!SUSPICIOUS.includes(finding)) continue;
    const attacks = find(country);
    attacks.requests += requests;
    attacks[refused ? "refused" : "passed"] += requests;
  }
  for (const { country } of bans) if (country) find(country).banned += 1;
  return [...known.values()].sort((a, b) => b.requests - a.requests || b.banned - a.banned);
}

/** Every hour of the day, the quiet ones included. */
export function hoursOf({ since, counts }: Findings): Hour[] {
  const start = Date.parse(since);
  const hours = Array.from({ length: HOURS }, (_, i): Hour => {
    return { at: start + i * HOUR, passed: 0, refused: 0 };
  });
  for (const { at, finding, refused, requests } of counts) {
    const hour = hours[(Date.parse(at) - start) / HOUR];
    if (hour && SUSPICIOUS.includes(finding)) hour[refused ? "refused" : "passed"] += requests;
  }
  return hours;
}

export function alertsOf({ passed, refused }: Outcome): number {
  return passed + refused;
}

/** The most alerts first, then the most attacks let through. */
function byAlerts(a: AlertCounts, b: AlertCounts): number {
  return alertsOf(b) - alertsOf(a) || b.passed - a.passed || b.notInspected - a.notInspected;
}

/** The routes, the ones with the most alerts first. */
export function routesOf({ counts }: { counts: Omit<FindingCount, "at">[] }): RouteSummary[] {
  const routes = new Map<string, RouteSummary>();
  for (const { workspace, route, finding, refused, requests } of counts) {
    // Nobody looked at these requests: they were refused for who sent them.
    if (UNSEEN.includes(finding)) continue;
    const key = JSON.stringify([workspace, route]);
    const known = routes.get(key) ?? { workspace, route, passed: 0, refused: 0, notInspected: 0 };
    routes.set(key, known);
    if (!SUSPICIOUS.includes(finding)) known.notInspected += requests;
    else known[refused ? "refused" : "passed"] += requests;
  }
  return [...routes.values()].sort(byAlerts);
}

/** The workspaces of these routes, the ones with the most alerts first. Each one keeps the order of its routes. */
export function workspacesOf(routes: RouteSummary[]): WorkspaceSummary[] {
  const workspaces = new Map<string, WorkspaceSummary>();
  for (const route of routes) {
    const { workspace, passed, refused, notInspected } = route;
    const known = workspaces.get(workspace);
    if (!known) {
      workspaces.set(workspace, { workspace, routes: [route], passed, refused, notInspected });
      continue;
    }
    known.routes.push(route);
    known.passed += passed;
    known.refused += refused;
    known.notInspected += notInspected;
  }
  return [...workspaces.values()].sort(byAlerts);
}

/** How many requests have this finding. */
export function countOf({ counts }: Findings, wanted: FindingName): number {
  return counts.reduce((sum, { finding, requests }) => sum + (finding === wanted ? requests : 0), 0);
}

/** The bans of a workspace, or all of them, the latest first. */
export function bansOf(bans: Ban[], workspace?: string): Ban[] {
  return bans
    .filter((ban) => !workspace || ban.workspace === workspace)
    .sort((a, b) => Date.parse(b.banned_at) - Date.parse(a.banned_at));
}

/** Whether two plugins may run on the same request. The route of one may be in the service of the other. */
function mayMeet(one: StoredObject, other: StoredObject): boolean {
  const differs = (field: "route" | "service") =>
    Boolean(one[field] && other[field] && one[field] !== other[field]);
  return one.workspace === other.workspace && !differs("route") && !differs("service");
}

/** Whether a plugin refuses requests that this one counts. */
function feeds(ban: StoredObject, { plugin, config }: StoredObject): boolean {
  const { mode, by } = (config ?? {}) as { mode?: string; by?: string };
  if (plugin === WAF) return mode === "block";
  // The limit of a route says nothing of an address.
  return (
    LIMITS.includes(plugin as string) &&
    by !== "route" &&
    Boolean((ban.config as { refusals?: number })?.refusals)
  );
}

/** The plugins that would ban, on routes where nothing is refused: they never ban anybody. */
export function idleBans(plugins: StoredObject[]): StoredObject[] {
  const enabled = plugins.filter((plugin) => plugin.enabled !== false);
  return enabled.filter(
    (ban) => ban.plugin === BAN && !enabled.some((other) => feeds(ban, other) && mayMeet(ban, other)),
  );
}

export function exceptionsOf(plugin: StoredObject): RuleException[] {
  const config = plugin.config as { exceptions?: RuleException[] } | undefined;
  return config?.exceptions ?? [];
}

/** Tells whether the plugin already ignores this rule in this field. A * stands for any text. */
export function isIgnored(
  exceptions: RuleException[],
  { id, field = "" }: Pick<FindingRule, "id" | "field">,
) {
  return exceptions.some((exception) => {
    if (exception.rule !== id) return false;
    if (!exception.field) return true;
    const pattern = exception.field
      .split("*")
      .map((text) => text.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"))
      .join(".*");
    return new RegExp(`^${pattern}$`, "is").test(field);
  });
}

/** The field to propose for an exception, or nothing when the plugin accepts none for this part. */
export function exceptionField(field: string, manifest?: PluginManifest): string {
  const cut = field.length >= LONGEST_FIELD ? `${field}*` : field;
  // The position in a list changes with each request: ARGS:json.items.0.note.
  const general = cut.startsWith("ARGS:json.") ? cut.replace(/\.\d+(?=\.|$)/g, ".*") : cut;
  const pattern = manifest?.schema.properties?.exceptions?.items?.properties?.field?.pattern;
  return pattern && new RegExp(pattern).test(general) ? general : "";
}

/** The plugin only accepts exceptions for the rules that look for attacks. */
export function mayIgnore(id: number | undefined, manifest?: PluginManifest): id is number {
  const { minimum = 0, maximum = 0 } = manifest?.schema.properties?.exceptions?.items?.properties?.rule ?? {};
  return id !== undefined && id >= minimum && id <= maximum;
}
