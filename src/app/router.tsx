import { type AnchorHTMLAttributes, type MouseEvent, useMemo, useSyncExternalStore } from "react";
import { KINDS, type Kind } from "../api/types";

/** Every screen of the portal. */
export type Route =
  | { page: "fleet" }
  | { page: "gateway"; name: string }
  | { page: "workspaces" }
  | { page: "configuration"; workspace: string }
  | { page: "list"; workspace: string; kind: Kind }
  /** preset fills in some fields of the new object, such as its service. */
  | { page: "new"; workspace: string; kind: Kind; preset?: Record<string, string> }
  | { page: "edit"; workspace: string; kind: Kind; name: string }
  | { page: "not-found" };

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
// Names of objects never start with a "+": these segments cannot be mistaken for one.
const NEW = "+new";
const CONFIGURATION = "+configuration";

export function parseRoute(url: string): Route {
  const { pathname, searchParams } = new URL(url, "http://portal");
  const path = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  const [section, first, second, third, ...rest] = path.split("/").filter(Boolean).map(decode);
  const notFound: Route = { page: "not-found" };
  if (rest.length > 0) return notFound;

  if (section === undefined) return { page: "fleet" };
  if (section === "workspaces" && !first) return { page: "workspaces" };
  if (section === "gateways" && first && !second) return { page: "gateway", name: first };
  if (section !== "w" || !first) return notFound;

  const workspace = first;
  if (second === CONFIGURATION && !third) return { page: "configuration", workspace };
  const kind = KINDS.find((candidate) => candidate === second);
  if (!kind) return notFound;
  if (!third) return { page: "list", workspace, kind };
  if (third === NEW) return { page: "new", workspace, kind, preset: Object.fromEntries(searchParams) };
  return { page: "edit", workspace, kind, name: third };
}

export function urlOf(route: Route): string {
  const join = (...segments: string[]) => `${BASE}/${segments.map(encodeURIComponent).join("/")}`;
  switch (route.page) {
    case "gateway":
      return join("gateways", route.name);
    case "workspaces":
      return join("workspaces");
    case "configuration":
      return `${join("w", route.workspace)}/${CONFIGURATION}`;
    case "list":
      return join("w", route.workspace, route.kind);
    case "new": {
      const query = new URLSearchParams(route.preset).toString();
      return `${join("w", route.workspace, route.kind)}/${NEW}${query && `?${query}`}`;
    }
    case "edit":
      return join("w", route.workspace, route.kind, route.name);
    default:
      return `${BASE}/`;
  }
}

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

const NAVIGATION = "soaig:navigation";

export function navigate(route: Route, { replace = false } = {}) {
  history[replace ? "replaceState" : "pushState"](null, "", urlOf(route));
  window.dispatchEvent(new Event(NAVIGATION));
  window.scrollTo(0, 0);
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
  const url = useSyncExternalStore(subscribe, () => location.pathname + location.search);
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
