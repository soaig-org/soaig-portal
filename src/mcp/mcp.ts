import type { McpTool, ObjectDocument, StoredObject } from "../api/types";

/** Everything that decides how agents reach a service. */
export interface Exposure {
  service: StoredObject;
  routes: StoredObject[];
  /** The enabled plugins that ask who calls, on any route. */
  protections: StoredObject[];
  /** The plugin that offers the service to agents, if any. */
  binding?: StoredObject;
}

export interface Endpoint {
  route: string;
  url: string;
  /** The headers that prove who calls: none when the application signs people in. Absent when anyone may. */
  credentials?: Record<string, string>;
  /** Agents send POST requests, which the route refuses. */
  refusesPost: boolean;
  /** The service receives the path of the route too. */
  keepsPath: boolean;
}

/** Shown when nothing names the host: only the reader knows the address of the gateway. */
export const EXAMPLE_HOST = "gateway.example.com";

const AUTHENTICATION = ["key-auth", "jwt", "oidc"];

export function exposureOf(
  service: StoredObject,
  everyRoute: StoredObject[],
  plugins: StoredObject[],
): Exposure {
  const routes = everyRoute.filter((route) => route.service === service.name);
  const isHere = ({ service: name, route }: StoredObject) =>
    name === service.name || routes.some((candidate) => candidate.name === route);
  return {
    service,
    routes,
    protections: plugins.filter(({ plugin, enabled }) => enabled && AUTHENTICATION.includes(String(plugin))),
    binding: plugins.find((candidate) => candidate.plugin === "mcp" && isHere(candidate)),
  };
}

/**
 * Where agents connect: one address for each route that the plugin covers. A route without host serves
 * those of its workspace.
 */
export function endpointsOf(
  { routes, protections, binding }: Exposure,
  workspaceHosts: string[] = [],
): Endpoint[] {
  const { path = "/mcp" } = (binding?.config ?? {}) as { path?: string };
  const defaultHost = completeHost(workspaceHosts) ?? EXAMPLE_HOST;
  return routes
    .filter(({ name }) => !binding?.route || binding.route === name)
    .map((route) => {
      const host = hostOf(route.hosts as string[] | undefined) ?? defaultHost;
      const prefix = ((route.paths as string[] | undefined)?.[0] ?? "").replace(/\/$/, "");
      const methods = route.methods as string[] | undefined;
      const protection = protections.find((plugin) => covers(plugin, route));
      return {
        route: route.name,
        url: `https://${host}${prefix}${path}`,
        credentials: protection && credentialsFor(protection),
        refusesPost: Boolean(methods && !methods.includes("POST")),
        keepsPath: route.strip_path === false && prefix !== "",
      };
    });
}

/** A wildcard is not an address: the reader has to choose the host. */
function hostOf(hosts: string[] = []): string | undefined {
  return completeHost(hosts) ?? (hosts.length > 0 ? EXAMPLE_HOST : undefined);
}

const completeHost = (hosts: string[]) => hosts.find((host) => !host.startsWith("*."));

function covers(plugin: StoredObject, route: StoredObject): boolean {
  return (
    (!plugin.route || plugin.route === route.name) &&
    (!plugin.service || plugin.service === route.service) &&
    !plugin.consumer
  );
}

function credentialsFor({ plugin, config }: StoredObject): Record<string, string> {
  const { resource, header_names: [header = "X-API-Key"] = [] } = config as {
    resource?: string;
    header_names?: string[];
  };
  if (plugin === "oidc") return { Authorization: "Bearer YOUR_TOKEN" };
  if (plugin === "jwt") return resource ? {} : { Authorization: "Bearer YOUR_TOKEN" };
  return { [header]: "YOUR_KEY" };
}

/** The configuration that most clients of MCP read. */
export function clientConfiguration(name: string, { url, credentials }: Endpoint): string {
  const server = {
    type: "http",
    url,
    ...(credentials && Object.keys(credentials).length > 0 && { headers: credentials }),
  };
  return JSON.stringify({ mcpServers: { [name]: server } }, null, 2);
}

/** The gateway already adds the path of the service: it is not repeated before each tool. */
export function pathAfterService(basePath: string, { path = "/" }: ObjectDocument): string {
  const prefix = String(path).replace(/\/$/, "");
  const isUnderIt = basePath === prefix || basePath.startsWith(`${prefix}/`);
  return (isUnderIt ? basePath.slice(prefix.length) : basePath) || "/";
}

/** The tools of a newer document, with the choices already made for the ones that existed. */
export function keepChoices(tools: McpTool[], current: McpTool[] = []): McpTool[] {
  const choices = new Map(
    current.map(({ name, enabled, view }) => [name, { enabled, ...(view && { view }) }]),
  );
  return tools.map((tool) => ({ ...tool, ...choices.get(tool.name) }));
}
