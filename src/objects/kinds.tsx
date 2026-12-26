import type { ReactNode } from "react";
import type { Kind, ObjectDocument, PluginManifest, ServiceActivity, StoredObject } from "../api/types";
import type { I18n } from "../i18n";
import { ServiceBadge } from "../infrastructure/ServiceBadge";
import { isProtection } from "../plugins/byCategory";
import { Badge } from "../ui/Badge";
import type { IconName } from "../ui/Icon";
import { PluginLogo } from "../ui/PluginLogo";
import { ObjectSwitch } from "./ObjectSwitch";

interface TableContext {
  /** Reads the objects again, after a change of one of them. */
  reload(): void;
  /** Names of the services that are off, in a list of routes. */
  disabledServices: string[];
  /** What the gateways say of the services, in a list of services. Absent while it is not known. */
  activity?: ServiceActivity[];
  /** What the plugins tell about themselves, in a list of plugins. */
  manifests: PluginManifest[];
}

interface Column {
  title: string;
  cell(object: StoredObject, i18n: I18n, table: TableContext): ReactNode;
}

interface KindDescription {
  title: string;
  one: string;
  /** Label of the button and title of the page that create one. */
  create: string;
  icon: IconName;
  summary: string;
  /** What deleting one changes for the traffic. */
  deletion: string;
  columns: Column[];
}

/** The fields whose value is the name of another object. */
export const REFERENCES: Partial<Record<string, Kind>> = {
  service: "services",
  route: "routes",
  upstream: "upstreams",
  consumer: "consumers",
};

const list = (value: unknown) => (value as string[] | undefined)?.join(", ");

export const KIND_DESCRIPTIONS: Record<Kind, KindDescription> = {
  services: {
    title: "Services",
    one: "Service",
    create: "New service",
    icon: "services",
    summary: "The APIs behind the gateway.",
    deletion: "The gateway forgets this API. A service that a route still uses cannot be deleted.",
    columns: [
      {
        title: "Health",
        cell: ({ name, enabled }, _, { activity }) =>
          activity &&
          enabled !== false && <ServiceBadge activity={activity.find((service) => service.name === name)} />,
      },
      { title: "Address", cell: (service) => <code className="address">{addressOf(service)}</code> },
      { title: "Upstream", cell: ({ upstream }) => upstream as string },
      {
        title: "State",
        cell: (service, _, { reload }) => <ObjectSwitch kind="services" object={service} onChange={reload} />,
      },
    ],
  },
  routes: {
    title: "Routes",
    one: "Route",
    create: "New route",
    icon: "routes",
    summary: "Which requests go to which service.",
    deletion: "The requests of this route will get a 404 answer.",
    columns: [
      { title: "Requests", cell: (route) => <code className="address">{matchOf(route)}</code> },
      { title: "Service", cell: ({ service }) => service as string },
      {
        title: "State",
        cell: (route, { t }, { reload, disabledServices }) => (
          <>
            <ObjectSwitch kind="routes" object={route} onChange={reload} />{" "}
            {disabledServices.includes(String(route.service)) && (
              <Badge tone="warning">{t("Service off")}</Badge>
            )}
          </>
        ),
      },
    ],
  },
  upstreams: {
    title: "Upstreams",
    one: "Upstream",
    create: "New upstream",
    icon: "upstreams",
    summary: "The addresses that share the traffic of a service.",
    deletion: "An upstream that a service still uses cannot be deleted.",
    columns: [
      {
        title: "Targets",
        cell: ({ targets }) => (
          <code className="address">{(targets as Target[]).map(hostAndPort).join(", ")}</code>
        ),
      },
      { title: "Health check", cell: ({ health_check }, { t }) => t(health_check ? "On" : "Off") },
    ],
  },
  consumers: {
    title: "Consumers",
    one: "Consumer",
    create: "New consumer",
    icon: "consumers",
    summary: "The applications and the people that call your APIs.",
    deletion: "A consumer that still has keys or plugins cannot be deleted.",
    columns: [
      { title: "Groups", cell: ({ groups }) => list(groups) },
      { title: "Custom id", cell: ({ custom_id }) => custom_id as string },
    ],
  },
  keys: {
    title: "API keys",
    one: "API key",
    create: "New API key",
    icon: "keys",
    summary: "What consumers show to call an API protected by the key-auth plugin.",
    deletion: "The gateways will refuse this key within seconds.",
    columns: [
      { title: "Consumer", cell: ({ consumer }) => consumer as string },
      {
        title: "Expires",
        cell: ({ expires_at }, { t, date }) => (expires_at ? date(expires_at as string) : t("Never")),
      },
    ],
  },
  plugins: {
    title: "Plugins",
    one: "Plugin",
    create: "New plugin",
    icon: "plugins",
    summary: "Authentication, quotas and transformations, on everything or on a part of the traffic.",
    deletion: "Requests will no longer go through this plugin. If it protects an API, that API becomes open.",
    columns: [
      {
        title: "Plugin",
        cell: ({ plugin }) => (
          <span className="plugin">
            <PluginLogo plugin={plugin as string} />
            <code>{plugin as string}</code>
          </span>
        ),
      },
      { title: "Version", cell: (binding, _, { manifests }) => manifestOf(binding, manifests)?.version },
      { title: "Author", cell: (binding, _, { manifests }) => manifestOf(binding, manifests)?.author },
      {
        title: "Applies to",
        cell: (binding, { t }) =>
          binding.paths ? (
            <code className="address">{matchOf(binding)}</code>
          ) : (
            scopeOf(binding) || t("Everything")
          ),
      },
      {
        title: "State",
        cell: (binding, _, { reload, manifests }) => (
          <ObjectSwitch
            kind="plugins"
            object={binding}
            isProtection={isProtection(manifestOf(binding, manifests))}
            onChange={reload}
          />
        ),
      },
    ],
  },
};

const manifestOf = ({ plugin }: StoredObject, manifests: PluginManifest[]) =>
  manifests.find(({ name }) => name === plugin);

interface Target {
  host: string;
  port: number;
}

const hostAndPort = ({ host, port }: Target) => `${host}:${port}`;

export function addressOf({ protocol, host, port, path }: ObjectDocument): string {
  return `${protocol}://${host}${port ? `:${port}` : ""}${path === "/" ? "" : path}`;
}

/** The requests of a route, such as "GET, POST api.example.com/orders". */
export function matchOf({ methods, hosts, paths }: ObjectDocument): string {
  const hostList = (hosts as string[] | undefined) ?? [""];
  const pathList = (paths as string[] | undefined) ?? ["/"];
  const places = hostList.flatMap((host) => pathList.map((path) => host + path));
  return [list(methods), places.join(", ")].filter(Boolean).join(" ");
}

function scopeOf({ service, route, consumer }: StoredObject): string {
  return [service, route, consumer].filter(Boolean).join(" + ");
}
