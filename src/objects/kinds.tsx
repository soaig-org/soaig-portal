import type { ReactNode } from "react";
import type { Kind, PluginManifest, StoredObject } from "../api/types";
import type { I18n } from "../i18n";
import type { IconName } from "../ui/Icon";
import { PluginLogo } from "../ui/PluginLogo";
import { PluginSwitch } from "./PluginSwitch";

interface Column {
  title: string;
  /** What it shows calls reload after a change of the object. The manifests only come with plugins. */
  cell(object: StoredObject, i18n: I18n, reload: () => void, manifests: PluginManifest[]): ReactNode;
}

interface KindDescription {
  title: string;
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
    create: "New service",
    icon: "services",
    summary: "The APIs behind the gateway.",
    deletion: "The gateway forgets this API. A service that a route still uses cannot be deleted.",
    columns: [
      { title: "Address", cell: (service) => <code>{addressOf(service)}</code> },
      { title: "Upstream", cell: ({ upstream }) => upstream as string },
    ],
  },
  routes: {
    title: "Routes",
    create: "New route",
    icon: "routes",
    summary: "Which requests go to which service.",
    deletion: "The requests of this route will get a 404 answer.",
    columns: [
      { title: "Requests", cell: (route) => <code>{matchOf(route)}</code> },
      { title: "Service", cell: ({ service }) => service as string },
    ],
  },
  upstreams: {
    title: "Upstreams",
    create: "New upstream",
    icon: "upstreams",
    summary: "The addresses that share the traffic of a service.",
    deletion: "An upstream that a service still uses cannot be deleted.",
    columns: [
      {
        title: "Targets",
        cell: ({ targets }) => <code>{(targets as Target[]).map(hostAndPort).join(", ")}</code>,
      },
      { title: "Health check", cell: ({ health_check }, { t }) => t(health_check ? "On" : "Off") },
    ],
  },
  consumers: {
    title: "Consumers",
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
      { title: "Version", cell: (binding, _, __, manifests) => manifestOf(binding, manifests)?.version },
      { title: "Author", cell: (binding, _, __, manifests) => manifestOf(binding, manifests)?.author },
      { title: "Applies to", cell: (binding, { t }) => scopeOf(binding) || t("Everything") },
      { title: "State", cell: (plugin, _, reload) => <PluginSwitch plugin={plugin} onChange={reload} /> },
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

export function addressOf({ protocol, host, port, path }: StoredObject): string {
  return `${protocol}://${host}${port ? `:${port}` : ""}${path === "/" ? "" : path}`;
}

/** The requests of a route, such as "GET, POST api.example.com/orders". */
export function matchOf({ methods, hosts, paths }: StoredObject): string {
  const hostList = (hosts as string[] | undefined) ?? [""];
  const pathList = (paths as string[] | undefined) ?? ["/"];
  const places = hostList.flatMap((host) => pathList.map((path) => host + path));
  return [list(methods), places.join(", ")].filter(Boolean).join(" ");
}

function scopeOf({ service, route, consumer }: StoredObject): string {
  return [service, route, consumer].filter(Boolean).join(" + ");
}
