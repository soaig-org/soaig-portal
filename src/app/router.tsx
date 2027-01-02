import { type AnchorHTMLAttributes, type MouseEvent, useMemo, useSyncExternalStore } from "react";
import { type AuditFilter, KINDS, type Kind } from "../api/types";
import { currentUrl, follow, moveTo } from "./leaving";

/** What a page with tabs shows. */
export interface Tab {
  /** The first one when it is absent. */
  tab?: string;
  /** In the tab of the plugins, the one to change, or NEW. */
  plugin?: string;
}

/** Every screen of the portal. */
export type Route =
  /** cluster only shows the gateways of this one. */
  | ({ page: "fleet"; cluster?: string } & Tab)
  /** workspace only shows this one, and what surrounds it. */
  | { page: "infrastructure"; workspace?: string }
  /** workspace only shows the attacks on this one. */
  | { page: "security"; workspace?: string }
  /** workspace only shows the addresses that this one refuses. */
  | { page: "bans"; workspace?: string }
  /** What was found on one route. */
  | { page: "route-security"; workspace: string; route: string }
  /** workspace only shows the consumers of this one. */
  | { page: "quotas"; workspace?: string }
  /** The current month by default, in every workspace. */
  | { page: "costs"; workspace?: string; month?: string }
  | { page: "gateway"; name: string }
  | { page: "new-gateway" }
  | { page: "workspaces" }
  | ({ page: "workspace"; workspace: string } & Tab)
  /** Who receives the problems by email. */
  | { page: "alerts" }
  /** The plugins to install on the gateways. */
  | { page: "marketplace" }
  /** Those of the control plane, or of this gateway. */
  | { page: "settings"; gateway?: string }
  | { page: "account" }
  | { page: "users" }
  | { page: "new-user" }
  /** Who may create their own account. */
  | { page: "sign-up" }
  /** What the sign in requires after the password. */
  | { page: "second-factor" }
  | ({ page: "user"; name: string } & Tab)
  /** Without a name, a new one. */
  | { page: "group"; name?: string }
  | { page: "clusters" }
  | { page: "cluster"; name?: string }
  | { page: "audit"; filter?: AuditFilter }
  | { page: "configuration"; workspace: string }
  /** other is absent until someone chooses it. */
  | { page: "compare"; workspace: string; other?: string }
  /** Publishes an API in a few questions. */
  | { page: "publish"; workspace: string }
  | { page: "list"; workspace: string; kind: Kind }
  /** preset fills in some fields of the new object, such as its service. */
  | { page: "new"; workspace: string; kind: Kind; preset?: Record<string, string> }
  | ({ page: "edit"; workspace: string; kind: Kind; name: string } & Tab)
  /** A service offered to AI agents. */
  | { page: "mcp"; workspace: string; service: string }
  | { page: "not-found" };

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
// Names never start with a "+": these segments cannot be mistaken for one.
export const NEW = "+new";
const CONFIGURATION = "+configuration";
const COMPARE = "+compare";
const MCP = "+mcp";
const PUBLISH = "+publish";

const PAGES = [
  "workspaces",
  "users",
  "sign-up",
  "second-factor",
  "clusters",
  "alerts",
  "marketplace",
  "account",
] as const;
/** Those that may only show one workspace. */
const FILTERED_PAGES = ["infrastructure", "security", "bans", "quotas"] as const;

export function parseRoute(url: string): Route {
  const { pathname, searchParams } = new URL(url, "http://portal");
  const path = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  const [section, first, second, third, fourth, ...rest] = path.split("/").filter(Boolean).map(decode);
  const notFound: Route = { page: "not-found" };
  if (section === "w" && first && second === "services" && third && fourth === MCP && rest.length === 0)
    return { page: "mcp", workspace: first, service: third };
  if (fourth) return notFound;

  const cluster = searchParams.get("cluster");
  if (section === undefined) return { page: "fleet", ...(cluster && { cluster }), ...tabOf(searchParams) };
  if (!first) {
    const page = PAGES.find((candidate) => candidate === section);
    if (page) return { page };
    const filtered = FILTERED_PAGES.find((candidate) => candidate === section);
    if (filtered) {
      const workspace = searchParams.get("workspace");
      return workspace ? { page: filtered, workspace } : { page: filtered };
    }
    if (section === "costs") {
      const [workspace, month] = ["workspace", "month"].map((name) => searchParams.get(name) || undefined);
      return { page: "costs", workspace, month };
    }
    if (section === "settings")
      return { page: "settings", gateway: searchParams.get("gateway") || undefined };
    if (section === "audit") return { page: "audit", filter: Object.fromEntries(searchParams) };
  }
  if (section === "users" && first && !second)
    return first === NEW ? { page: "new-user" } : { page: "user", name: first, ...tabOf(searchParams) };
  if (section === "gateways" && first && !second)
    return first === NEW ? { page: "new-gateway" } : { page: "gateway", name: first };
  if (section === "workspaces" && first && !second)
    return { page: "workspace", workspace: first, ...tabOf(searchParams) };
  if ((section === "groups" || section === "clusters") && first && !second) {
    const page = section === "groups" ? "group" : "cluster";
    return first === NEW ? { page } : { page, name: first };
  }
  if (section === "security" && first && second && !third)
    return { page: "route-security", workspace: first, route: second };
  if (section !== "w" || !first) return notFound;

  const workspace = first;
  if (second === CONFIGURATION && !third) return { page: "configuration", workspace };
  if (second === COMPARE && !third)
    return { page: "compare", workspace, other: searchParams.get("with") || undefined };
  if (second === PUBLISH && !third) return { page: "publish", workspace };
  const kind = KINDS.find((candidate) => candidate === second);
  if (!kind) return notFound;
  if (!third) return { page: "list", workspace, kind };
  if (third === NEW) return { page: "new", workspace, kind, preset: Object.fromEntries(searchParams) };
  return { page: "edit", workspace, kind, name: third, ...tabOf(searchParams) };
}

function tabOf(parameters: URLSearchParams): Tab {
  const [tab, plugin] = [parameters.get("tab"), parameters.get("plugin")];
  return { ...(tab && { tab }), ...(plugin && { plugin }) };
}

export function urlOf(route: Route): string {
  const join = (...segments: string[]) => `${BASE}/${segments.map(encodeURIComponent).join("/")}`;
  switch (route.page) {
    case "gateway":
      return join("gateways", route.name);
    case "new-gateway":
      return `${join("gateways")}/${NEW}`;
    case "workspaces":
    case "users":
    case "sign-up":
    case "second-factor":
    case "clusters":
    case "alerts":
    case "marketplace":
    case "account":
      return join(route.page);
    case "workspace":
      return join("workspaces", route.workspace) + queryOfTab(route);
    case "new-user":
      return `${join("users")}/${NEW}`;
    case "user":
      return join("users", route.name) + queryOfTab(route);
    case "group":
    case "cluster":
      return route.name ? join(`${route.page}s`, route.name) : `${join(`${route.page}s`)}/${NEW}`;
    case "audit":
      return join("audit") + queryOf(route.filter);
    case "infrastructure":
    case "security":
    case "bans":
    case "quotas":
      return join(route.page) + queryOf(route.workspace ? { workspace: route.workspace } : {});
    case "costs":
      return (
        join("costs") +
        queryOf({
          ...(route.workspace && { workspace: route.workspace }),
          ...(route.month && { month: route.month }),
        })
      );
    case "settings":
      return join("settings") + queryOf(route.gateway ? { gateway: route.gateway } : {});
    case "route-security":
      return join("security", route.workspace, route.route);
    case "configuration":
      return `${join("w", route.workspace)}/${CONFIGURATION}`;
    case "compare":
      return `${join("w", route.workspace)}/${COMPARE}${queryOf(route.other ? { with: route.other } : {})}`;
    case "publish":
      return `${join("w", route.workspace)}/${PUBLISH}`;
    case "list":
      return join("w", route.workspace, route.kind);
    case "new":
      return `${join("w", route.workspace, route.kind)}/${NEW}${queryOf(route.preset)}`;
    case "edit":
      return join("w", route.workspace, route.kind, route.name) + queryOfTab(route);
    case "mcp":
      return `${join("w", route.workspace, "services", route.service)}/${MCP}`;
    case "fleet":
      return `${BASE}/${queryOf({ ...(route.cluster && { cluster: route.cluster }), ...(route.tab && { tab: route.tab }) })}`;
    default:
      return `${BASE}/`;
  }
}

/** The same for the addresses of one page: its tabs only change what it shows. */
export function pageOf(route: Route): string {
  return urlOf("tab" in route || "plugin" in route ? { ...route, tab: undefined, plugin: undefined } : route);
}

const queryOfTab = ({ tab, plugin }: Tab) => queryOf({ ...(tab && { tab }), ...(plugin && { plugin }) });

function queryOf(parameters: object = {}): string {
  const query = new URLSearchParams(Object.entries(parameters)).toString();
  return query && `?${query}`;
}

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

const NAVIGATION = "soaig:navigation";

/** Asks first when the page has changes that are not saved. With replace, the page is finished: it never asks. */
export function navigate(route: Route, { replace = false } = {}) {
  const url = urlOf(route);
  const show = (change: "replaceState" | "pushState") => () => {
    history[change](null, "", url);
    window.dispatchEvent(new Event(NAVIGATION));
    window.scrollTo(0, 0);
  };
  if (replace) follow(show("replaceState"));
  else moveTo(url, show("pushState"));
}

function subscribe(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener(NAVIGATION, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(NAVIGATION, listener);
  };
}

export function useRoute(): Route {
  const url = useSyncExternalStore(subscribe, currentUrl);
  return useMemo(() => parseRoute(url), [url]);
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { to: Route };

/** A real link: it can be copied, or opened in another tab. */
export function Link({ to, onClick, ...props }: LinkProps) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (event.defaultPrevented || opensElsewhere) return;
    event.preventDefault();
    navigate(to);
  };
  return <a {...props} href={urlOf(to)} onClick={follow} />;
}
