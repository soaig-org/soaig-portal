import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Link, navigate, parseRoute, type Route, urlOf, useRoute } from "./router";

describe("routes", () => {
  it.each<[string, Route]>([
    ["/portal/", { page: "fleet" }],
    ["/portal/workspaces", { page: "workspaces" }],
    ["/portal/workspaces/shop", { page: "workspace", workspace: "shop" }],
    ["/portal/workspaces/shop?tab=domains", { page: "workspace", workspace: "shop", tab: "domains" }],
    [
      "/portal/w/default/routes/orders?tab=plugins&plugin=%2Bnew",
      { page: "edit", workspace: "default", kind: "routes", name: "orders", tab: "plugins", plugin: "+new" },
    ],
    ["/portal/account", { page: "account" }],
    ["/portal/?cluster=payments", { page: "fleet", cluster: "payments" }],
    ["/portal/infrastructure", { page: "infrastructure" }],
    ["/portal/infrastructure?workspace=shop", { page: "infrastructure", workspace: "shop" }],
    ["/portal/security", { page: "security" }],
    ["/portal/security?workspace=shop", { page: "security", workspace: "shop" }],
    ["/portal/bans?workspace=shop", { page: "bans", workspace: "shop" }],
    ["/portal/security/shop/orders%2Fv1", { page: "route-security", workspace: "shop", route: "orders/v1" }],
    ["/portal/quotas", { page: "quotas" }],
    ["/portal/quotas?workspace=shop", { page: "quotas", workspace: "shop" }],
    ["/portal/clusters", { page: "clusters" }],
    ["/portal/clusters/+new", { page: "cluster" }],
    ["/portal/clusters/payments", { page: "cluster", name: "payments" }],
    ["/portal/groups/+new", { page: "group" }],
    ["/portal/groups/%2Fteam%2Fadmin", { page: "group", name: "/team/admin" }],
    ["/portal/alerts", { page: "alerts" }],
    ["/portal/marketplace", { page: "marketplace" }],
    ["/portal/settings", { page: "settings" }],
    ["/portal/settings?gateway=eu-1", { page: "settings", gateway: "eu-1" }],
    ["/portal/users", { page: "users" }],
    ["/portal/users/+new", { page: "new-user" }],
    ["/portal/users/alice", { page: "user", name: "alice" }],
    ["/portal/users/alice?tab=role", { page: "user", name: "alice", tab: "role" }],
    ["/portal/audit?kind=route&name=a+b", { page: "audit", filter: { kind: "route", name: "a b" } }],
    ["/portal/gateways/eu%2F1", { page: "gateway", name: "eu/1" }],
    ["/portal/w/default/+configuration", { page: "configuration", workspace: "default" }],
    ["/portal/w/default/+compare", { page: "compare", workspace: "default" }],
    ["/portal/w/default/+compare?with=shop", { page: "compare", workspace: "default", other: "shop" }],
    ["/portal/w/default/services/orders/+mcp", { page: "mcp", workspace: "default", service: "orders" }],
    ["/portal/w/default/+publish", { page: "publish", workspace: "default" }],
    ["/portal/w/default/routes", { page: "list", workspace: "default", kind: "routes" }],
    ["/portal/w/default/keys/new", { page: "edit", workspace: "default", kind: "keys", name: "new" }],
    [
      "/portal/w/default/keys/+new?consumer=app",
      { page: "new", workspace: "default", kind: "keys", preset: { consumer: "app" } },
    ],
  ])("%s is read and written", (url, route) => {
    expect(parseRoute(url)).toEqual(route);
    expect(urlOf(route)).toBe(url);
  });

  it.each([
    "/portal/other",
    "/portal/w",
    "/portal/w/default/cats",
    "/portal/w/a/keys/b/c",
    "/portal/gateways/a/b",
    "/portal/users/a/b",
    "/portal/groups",
    "/portal/clusters/a/b",
    "/portal/audit/a",
    "/portal/security/shop",
    "/portal/security/shop/orders/a",
  ])("%s is not found", (url) => expect(parseRoute(url)).toEqual({ page: "not-found" }));

  it("accepts an address that is not well encoded", () => {
    expect(parseRoute("/portal/gateways/100%")).toEqual({ page: "gateway", name: "100%" });
  });
});

describe("Link", () => {
  const Page = () => (
    <>
      <p>{useRoute().page}</p>
      <Link to={{ page: "workspaces" }}>go</Link>
    </>
  );

  it("changes the page without loading it", () => {
    render(<Page />);
    fireEvent.click(screen.getByText("go"));
    expect(screen.getByText("workspaces")).toBeTruthy();
    act(() => navigate({ page: "fleet" }));
    expect(screen.getByText("fleet")).toBeTruthy();
  });

  it("lets the browser open another tab", () => {
    render(<Page />);
    const link = screen.getByText("go");
    const click = createEvent.click(link, { ctrlKey: true });
    // jsdom cannot open the tab: only the choice of the link matters.
    link.addEventListener("click", (event) => event.preventDefault(), { once: true });
    fireEvent(link, click);
    expect(screen.getByText("fleet")).toBeTruthy();
  });
});
