import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { McpConfig, McpTool, ObjectDocument } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";
import { clientConfiguration, endpointsOf, exposureOf, keepChoices, pathAfterService } from "./mcp";

const PAGE = "w/default/services/orders/+mcp";

const tool = (name: string, method: string, enabled: boolean): McpTool => ({
  name,
  method,
  enabled,
  path: "/orders",
  description: `The tool ${name}.`,
});

const mcp = (fields: ObjectDocument = {}) =>
  stored("orders-mcp", {
    plugin: "mcp",
    enabled: true,
    service: "orders",
    config: { path: "/mcp", instructions: "Be careful.", tools: [tool("listOrders", "GET", false)] },
    ...fields,
  });

describe("endpointsOf", () => {
  const service = stored("orders");
  const route = (fields: ObjectDocument = {}) => stored("public", { service: "orders", ...fields });
  const endpoint = (routeFields: ObjectDocument, ...plugins: ObjectDocument[]) => {
    const bindings = plugins.map((plugin) => stored("protection", { enabled: true, config: {}, ...plugin }));
    return endpointsOf(exposureOf(service, [route(routeFields)], bindings))[0];
  };

  it.each([
    [{}, "https://gateway.example.com/mcp"],
    [{ paths: ["/"] }, "https://gateway.example.com/mcp"],
    [{ paths: ["/orders", "/old"], hosts: ["api.example.com"] }, "https://api.example.com/orders/mcp"],
    [{ hosts: ["*.example.com", "api.example.com"] }, "https://api.example.com/mcp"],
    [{ hosts: ["*.example.com"] }, "https://gateway.example.com/mcp"],
  ])("gives the address of the route %j", (fields, url) => {
    expect(endpoint(fields)?.url).toBe(url);
  });

  it.each([
    [["*.shop.example.com", "shop.example.com"], "https://shop.example.com/mcp"],
    [["*.shop.example.com"], "https://gateway.example.com/mcp"],
  ])("gives a route without host the one of its workspace, among %j", (hosts, url) => {
    expect(endpointsOf(exposureOf(service, [route()], []), hosts)[0]?.url).toBe(url);
  });

  it("follows the path of the plugin, on the only route that it covers", () => {
    const binding = mcp({ service: undefined, route: "public", config: { path: "/agents" } });
    const routes = [route(), stored("private", { service: "orders" }), stored("other", { service: "other" })];
    expect(endpointsOf(exposureOf(service, routes, [binding])).map(({ url }) => url)).toEqual([
      "https://gateway.example.com/agents",
    ]);
  });

  it.each([
    [{ plugin: "key-auth" }, { "X-API-Key": "YOUR_KEY" }],
    [{ plugin: "key-auth", route: "public", config: { header_names: ["Key"] } }, { Key: "YOUR_KEY" }],
    [{ plugin: "jwt", service: "orders" }, { Authorization: "Bearer YOUR_TOKEN" }],
    [{ plugin: "oidc", service: "orders" }, { Authorization: "Bearer YOUR_TOKEN" }],
    [{ plugin: "jwt", config: { resource: "https://api.test/orders/mcp" } }, {}],
    [{ plugin: "key-auth", enabled: false }, undefined],
    [{ plugin: "key-auth", route: "private" }, undefined],
    [{ plugin: "key-auth", service: "other" }, undefined],
    [{ plugin: "key-auth", consumer: "app" }, undefined],
    [{ plugin: "cors" }, undefined],
  ])("knows what %j asks for", (plugin, credentials) => {
    expect(endpoint({}, plugin)?.credentials).toEqual(credentials);
  });

  it("sees the routes that agents cannot use as they are", () => {
    expect(endpoint({ methods: ["GET"], paths: ["/orders"], strip_path: false })).toMatchObject({
      refusesPost: true,
      keepsPath: true,
    });
    expect(endpoint({ methods: ["GET", "POST"], strip_path: false })).toMatchObject({
      refusesPost: false,
      keepsPath: false,
    });
  });
});

it("writes the configuration of a client", () => {
  const endpoint = {
    route: "public",
    url: "https://a.example.com/mcp",
    refusesPost: false,
    keepsPath: false,
  };
  expect(JSON.parse(clientConfiguration("orders", endpoint))).toEqual({
    mcpServers: { orders: { type: "http", url: "https://a.example.com/mcp" } },
  });
  // The application signs people in: there is no header to write.
  expect(clientConfiguration("orders", { ...endpoint, credentials: {} })).toBe(
    clientConfiguration("orders", endpoint),
  );
  expect(clientConfiguration("orders", { ...endpoint, credentials: { Key: "YOUR_KEY" } })).toContain(
    '"Key": "YOUR_KEY"',
  );
});

it.each([
  ["/", undefined, "/"],
  ["/v1", undefined, "/v1"],
  ["/v1", "/", "/v1"],
  ["/v1", "/v1", "/"],
  ["/api/v1", "/api/", "/v1"],
  ["/api-v1", "/api", "/api-v1"],
])("does not repeat the path of the service: %s after %s", (basePath, path, expected) => {
  expect(pathAfterService(basePath, { path })).toBe(expected);
});

it("keeps the choices made before a new document", () => {
  const tools = [tool("a", "GET", true), tool("b", "POST", false), tool("c", "GET", true)];
  const current: McpTool[] = [{ ...tool("a", "GET", false), view: "data" }, tool("b", "POST", true)];
  const kept = keepChoices(tools, current);
  expect(kept.map(({ enabled }) => enabled)).toEqual([false, true, true]);
  expect(kept.map(({ view }) => view)).toEqual(["data", undefined, undefined]);
});

describe("McpPage", () => {
  let api: FakeAdminApi;
  beforeEach(() => {
    api = new FakeAdminApi();
    api.proposal = {
      base_path: "/",
      tools: [tool("listOrders", "GET", true), tool("createOrder", "POST", false)],
      skipped: [{ method: "POST", path: "/files", reason: "The body is not JSON." }],
    };
  });
  const savedConfig = () =>
    api.objects.plugins.find(({ name }) => name === "orders-mcp")?.config as McpConfig;

  it("offers a service from its OpenAPI file, then tells how to connect", async () => {
    const { user } = openPortal("w/default/services/orders", api);
    await user.click(await screen.findByRole("link", { name: "Expose as MCP" }));

    const file = new File(["openapi: 3.1.0"], "orders.yaml");
    await user.upload(await screen.findByLabelText("OpenAPI file, in YAML or JSON"), file);
    await waitFor(() =>
      expect(screen.getByLabelText<HTMLTextAreaElement>("Or paste it here").value).toBe("openapi: 3.1.0"),
    );
    await user.click(screen.getByRole("button", { name: "Read the operations" }));
    expect(await screen.findByText("The body is not JSON.")).toBeTruthy();
    expect(api.bodies.at(-1)).toBe("openapi: 3.1.0");
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "createOrder" }).checked).toBe(false);

    await user.click(screen.getByRole("checkbox", { name: "createOrder" }));
    await user.click(screen.getByRole("checkbox", { name: "Interface of listOrders" }));
    await user.click(screen.getByRole("checkbox", { name: "Interface of createOrder" }));
    await user.click(screen.getByRole("checkbox", { name: "Interface of createOrder" }));
    await user.click(screen.getByRole("button", { name: "Expose the selected tools (2)" }));

    expect(await screen.findByText("https://gateway.example.com/orders/mcp")).toBeTruthy();
    expect(api.objects.plugins).toContainEqual(
      expect.objectContaining({ name: "orders-mcp", plugin: "mcp", service: "orders" }),
    );
    expect(savedConfig().tools.map(({ enabled }) => enabled)).toEqual([true, true]);
    expect(savedConfig().tools.map((saved) => "view" in saved)).toEqual([true, false]);
    expect(screen.getByText("Anyone who reaches the gateway can call these tools.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ask for a key" }).getAttribute("href")).toContain(
      "plugins/+new?plugin=key-auth&service=orders",
    );
  });

  it("updates the tools, and nothing else", async () => {
    api.objects.plugins = [mcp()];
    const { user } = openPortal(PAGE, api);
    await user.type(await screen.findByLabelText("Or paste it here"), "newer");
    await user.click(screen.getByRole("button", { name: "Read the operations" }));
    // It was off: it stays off.
    expect((await screen.findByRole<HTMLInputElement>("checkbox", { name: "listOrders" })).checked).toBe(
      false,
    );
    expect(screen.getByRole<HTMLButtonElement>("button", { name: /^Expose/ }).disabled).toBe(true);
    await user.click(screen.getByRole("button", { name: "Select everything" }));
    await user.clear(screen.getByLabelText("Base path"));
    await user.type(screen.getByLabelText("Base path"), "/v2");
    await user.click(screen.getByRole("button", { name: "Expose the selected tools (2)" }));

    await waitFor(() => expect(savedConfig().tools).toHaveLength(2));
    expect(savedConfig()).toMatchObject({ path: "/mcp", instructions: "Be careful.", base_path: "/v2" });
    expect(await screen.findByLabelText("Or paste it here")).toBeTruthy();
  });

  it("goes back to the document", async () => {
    const { user } = openPortal(PAGE, api);
    await user.type(await screen.findByLabelText("Or paste it here"), "document");
    await user.click(screen.getByRole("button", { name: "Read the operations" }));
    await user.click(await screen.findByRole("button", { name: "Select nothing" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByLabelText("Or paste it here")).toBeTruthy();
  });

  it("shows why a document is refused", async () => {
    api.fail("POST /v1/mcp/tools", 422, "This is not an OpenAPI 3 document.");
    const { user } = openPortal(PAGE, api);
    await user.type(await screen.findByLabelText("Or paste it here"), "nothing");
    await user.click(screen.getByRole("button", { name: "Read the operations" }));
    expect(await screen.findByText("This is not an OpenAPI 3 document.")).toBeTruthy();
  });

  it("warns about what stops the agents", async () => {
    api.objects.plugins = [mcp()];
    api.objects.routes = [
      stored("read", { service: "orders", paths: ["/read"], methods: ["GET"], strip_path: false }),
    ];
    openPortal(PAGE, api);
    expect(await screen.findByText(/The route read refuses POST requests/)).toBeTruthy();
    expect(screen.getByText(/The route read keeps its path/)).toBeTruthy();
  });

  it("asks for a route", async () => {
    api.objects.plugins = [mcp()];
    api.objects.routes = [];
    openPortal(PAGE, api);
    const notice = (await screen.findByText("No route leads to this service yet."))
      .parentElement as HTMLElement;
    expect(within(notice).getByRole("link", { name: "New route" })).toBeTruthy();
  });

  it("only shows the connection to a viewer", async () => {
    api.objects.plugins = [mcp()];
    api.signInAs({ name: "alice", administrator: false, roles: { "*": "viewer" } });
    openPortal(PAGE, api);
    expect(await screen.findByText("Connect an agent")).toBeTruthy();
    expect(screen.queryByLabelText("Or paste it here")).toBeNull();
  });

  it("shows why the page is empty", async () => {
    openPortal("w/default/services/nothing/+mcp", api);
    expect(await screen.findByText("This object does not exist.")).toBeTruthy();
  });
});
