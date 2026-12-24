import type { NamedObject, ObjectDocument, PluginManifest, Scope, StoredObject } from "../api/types";

/** From what applies to everything to what applies to one consumer. */
export const SCOPES: Scope[] = ["global", "service", "route", "consumer"];

export const SCOPE_TITLES: Record<Scope, string> = {
  global: "Everything",
  service: "Service",
  route: "Route",
  consumer: "Consumer",
};

export function scopeOf({ service, route, consumer, paths }: ObjectDocument): Scope {
  if (consumer) return "consumer";
  if (route || paths) return "route"; // a plugin with paths runs on a route with its name
  return service ? "service" : "global";
}

export const defaultPriority = ({ plugin }: StoredObject, manifests: PluginManifest[]) =>
  manifests.find(({ name }) => name === plugin)?.priority ?? 0;

/** Orders the plugins as the gateways run them: the highest priority first, then by name. */
export function byPriority(manifests: PluginManifest[]) {
  const priorities = new Map(manifests.map(({ name, priority }) => [name, priority ?? 0]));
  const priorityOf = ({ plugin, priority }: NamedObject) =>
    (priority as number | undefined) ?? priorities.get(plugin as string) ?? 0;
  return (a: NamedObject, b: NamedObject) =>
    priorityOf(b) - priorityOf(a) || compare(String(a.plugin), String(b.plugin)) || compare(a.name, b.name);
}

const compare = (a: string, b: string) => (a < b ? -1 : Number(a > b));

/** Which of two plugins with the same priority runs first. */
export const isPriorTo = (plugin: string, other: string) => compare(plugin, other) < 0;

const GROUP_TITLES: Record<Scope, string> = {
  global: "On everything",
  service: "On a service",
  route: "On a route",
  consumer: "For a consumer",
};

/** The plugins of each scope, in the order they run. A scope without any is left out. */
export function groupByScope<T extends NamedObject>(plugins: T[], manifests: PluginManifest[]) {
  const groups = Map.groupBy(plugins.toSorted(byPriority(manifests)), scopeOf);
  return SCOPES.flatMap((scope) => {
    const objects = groups.get(scope);
    return objects ? [{ title: GROUP_TITLES[scope], objects }] : [];
  });
}

export interface Step {
  /** The settings that apply. */
  applied: NamedObject;
  /** Those of the same plugin that a more specific one replaces, at most one for each other scope. */
  replaced: NamedObject[];
}

/** What a request goes through, in order. A plugin that acts at several moments is in several lists. */
export interface RequestPath {
  /** Before the service. */
  request: Step[];
  /** Between the answer of the service and the client. */
  response: Step[];
  /** Once the client has its answer. */
  end: Step[];
}

/**
 * The plugins that run for the requests of a route, as soaig-core decides: resolve in
 * internal/config/bindings.go keeps the most specific settings of each plugin, and
 * dataplane/soaig/plugins.lua orders them, by the `priority` of these settings or by the one of the plugin.
 * The phase `rewrite` is left out: it runs before the gateway knows the route.
 */
export function pathOf(
  plugins: NamedObject[],
  manifests: PluginManifest[],
  route: NamedObject,
  consumer?: string,
): RequestPath {
  const applicable = plugins
    .filter((plugin) => appliesTo(plugin, route, consumer))
    .sort((a, b) => precision(b) - precision(a));
  const compare = byPriority(manifests);
  const steps = [...Map.groupBy(applicable, ({ plugin }) => plugin).values()]
    .sort((a, b) => compare(leaderOf(a), leaderOf(b)))
    .map(stepOf);

  const phases = new Map(manifests.map((manifest) => [manifest.name, manifest.phases ?? []]));
  const during = (phase: string) =>
    steps.filter(({ applied }) => phases.get(applied.plugin as string)?.includes(phase));
  return {
    request: during("access"),
    response: [...new Set([...during("header_filter"), ...during("body_filter")])],
    end: during("log"),
  };
}

function appliesTo(plugin: NamedObject, route: NamedObject, consumer?: string): boolean {
  if (plugin.enabled === false) return false;
  if (plugin.consumer && plugin.consumer !== consumer) return false;
  if (plugin.paths) return plugin.name === route.name;
  if (plugin.route) return plugin.route === route.name;
  return !plugin.service || plugin.service === route.service;
}

/** The settings of a consumer win over all the others, even over those of the route. */
function precision({ service, route, consumer, paths }: NamedObject): number {
  const place = route || paths ? 2 : Number(Boolean(service));
  return place + (consumer ? 3 : 0);
}

/** The settings that give its position to a plugin: the order does not depend on the consumer. */
function leaderOf(bindings: NamedObject[]): NamedObject {
  return bindings.find(({ consumer }) => !consumer) ?? (bindings[0] as NamedObject);
}

/** The most specific settings come first. */
function stepOf([applied, ...others]: NamedObject[]): Step {
  const seen = new Set([scopeOf(applied as NamedObject)]);
  const replaced = others.filter((other) => {
    const isFirst = !seen.has(scopeOf(other));
    seen.add(scopeOf(other));
    return isFirst;
  });
  return { applied: applied as NamedObject, replaced };
}
