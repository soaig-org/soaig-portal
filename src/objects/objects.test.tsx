import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { MANIFESTS, stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

const lastBody = (api: FakeAdminApi) => JSON.parse(api.bodies.at(-1) ?? "null");

describe("ListPage", () => {
  it.each([
    ["services", "http://orders.internal:8080"],
    ["routes", "/orders"],
    ["upstreams", "10.0.0.1:80"],
    ["consumers", "partners"],
    ["keys", "Never"],
    ["plugins", "rate-limiting"],
  ])("sums up the %s", async (kind, text) => {
    openPortal(`w/default/${kind}`);
    expect(await screen.findByText(text)).toBeTruthy();
  });

  it("tells the version and the author of each plugin", async () => {
    openPortal("w/default/plugins");
    expect(await screen.findByRole("cell", { name: "0.1.0" })).toBeTruthy();
    expect(screen.getByRole("cell", { name: "Soaig" })).toBeTruthy();
  });

  it("tells the health of each service of the workspace", async () => {
    const api = new FakeAdminApi();
    const [orders] = api.objects.services;
    if (!orders) throw new Error("The fake API has no service.");
    api.objects.services = [
      orders,
      { ...orders, id: "quiet", name: "quiet" },
      { ...orders, id: "off", name: "off", enabled: false },
    ];
    const failing = { state: "error", requests: 3, errors: 3, last_error_status: 502 } as const;
    api.activity.services = [
      { workspace: "staging", name: "quiet", ...failing },
      { workspace: "default", name: "orders", ...failing },
    ];
    openPortal("w/default/services", api);
    const row = (name: string) => within(screen.getByRole("row", { name: new RegExp(`^${name} `) }));
    expect(await screen.findByText("HTTP 502")).toBeTruthy();
    expect(row("orders").getByText("HTTP 502")).toBeTruthy();
    expect(row("quiet").getByText("No traffic")).toBeTruthy();
    expect(row("off").queryByText("No traffic")).toBeNull();
  });

  it("searches in every field", async () => {
    const { user } = openPortal("w/default/routes");
    await user.type(await screen.findByRole("searchbox"), "/ord");
    expect(screen.getByRole("link", { name: "orders" })).toBeTruthy();
    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(screen.getByText("Nothing matches “/ordzzz”.")).toBeTruthy();
  });

  it("proposes to create the first object", async () => {
    const api = new FakeAdminApi();
    api.objects.upstreams = [];
    openPortal("w/default/upstreams", api);
    expect(await screen.findByText("Nothing here yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "New upstream" })).toBeTruthy();
  });

  it("shows why the list is missing", async () => {
    const api = new FakeAdminApi();
    api.fail("GET /v1/workspaces/default/routes?limit=1000", 404, "This object does not exist.");
    openPortal("w/default/routes", api);
    expect(await screen.findByText("This object does not exist.")).toBeTruthy();
  });
});

describe("ObjectSwitch", () => {
  it.each([
    ["services", "The requests of its routes get a 503 answer."],
    ["routes", "Its requests get a 503 answer."],
  ] as const)("turns off and on one of the %s that was saved before this field", async (kind, effect) => {
    const { api, user } = openPortal(`w/default/${kind}`);
    const [before] = api.objects[kind];
    const orders = () => screen.findByRole("switch", { name: "Turn on orders" });
    expect((await orders()).getAttribute("aria-checked")).toBe("true");
    await user.click(await orders());
    expect(await screen.findByText(`orders is off. ${effect}`)).toBeTruthy();
    expect(api.objects[kind]).toMatchObject([{ ...before, enabled: false, updated_at: expect.anything() }]);

    await waitFor(async () => expect((await orders()).getAttribute("aria-checked")).toBe("false"));
    await user.click(await orders());
    expect(await screen.findByText(/orders is on/)).toBeTruthy();
    expect(api.objects[kind]).toMatchObject([{ enabled: true }]);
  });

  it.each(["w/default/routes", "w/default/services/orders?tab=routes"])(
    "tells that the service of a route is off, from %s",
    async (path) => {
      const api = new FakeAdminApi();
      openPortal(path, api);
      await screen.findByRole("switch", { name: "Turn on orders" });
      expect(screen.queryByText("Service off")).toBeNull();
      cleanup();

      api.objects.services = api.objects.services.map((service) => ({ ...service, enabled: false }));
      openPortal(path, api);
      expect(await screen.findByText("Service off")).toBeTruthy();
    },
  );

  const request = "GET /v1/workspaces/default/plugins/orders-quota";
  const theSwitch = () => screen.findByRole("switch", { name: "Turn on orders-quota" });
  /** Until the plugins are known, turning any of them off is asked first. */
  const theVersion = () => screen.findByRole("cell", { name: "0.1.0" });

  it.each([
    ["the list of plugins", "w/default/plugins"],
    ["the route of the plugin", "w/default/routes/orders?tab=plugins"],
  ])("turns a plugin off and on again, from %s", async (_, path) => {
    const { api, user } = openPortal(path);
    const [before] = api.objects.plugins;
    if (path === "w/default/plugins") await theVersion();
    await user.click(await theSwitch());
    expect(await screen.findByText(/orders-quota is off/)).toBeTruthy();
    await waitFor(async () => expect((await theSwitch()).getAttribute("aria-checked")).toBe("false"));
    expect(api.objects.plugins).toMatchObject([{ enabled: false, route: "orders", config: before?.config }]);

    await user.click(await theSwitch());
    expect(await screen.findByText(/orders-quota is on/)).toBeTruthy();
    expect(api.objects.plugins).toMatchObject([{ enabled: true }]);
  });

  it.each([
    ["the list of plugins", "w/default/plugins"],
    ["the route of the plugin", "w/default/routes/orders?tab=plugins"],
  ])("asks before turning off what protects an API, from %s", async (_, path) => {
    const api = new FakeAdminApi();
    api.objects.plugins = api.objects.plugins.map((binding) => ({ ...binding, plugin: "key-auth" }));
    const { user } = openPortal(path, api);
    await user.click(await theSwitch());
    const dialog = () => within(screen.getByRole("dialog", { name: "Turn off orders-quota?" }));
    await user.click(dialog().getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.objects.plugins).toMatchObject([{ enabled: true }]);

    await user.click(await theSwitch());
    await user.click(dialog().getByRole("button", { name: "Turn off" }));
    expect(await screen.findByText(/orders-quota is off/)).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.objects.plugins).toMatchObject([{ enabled: false }]);

    await waitFor(async () => expect((await theSwitch()).getAttribute("aria-checked")).toBe("false"));
    await user.click(await theSwitch());
    expect(await screen.findByText(/orders-quota is on/)).toBeTruthy();
  });

  it("keeps the settings that someone else saved meanwhile", async () => {
    const { api, user } = openPortal("w/default/plugins");
    await theVersion();
    api.objects.plugins = api.objects.plugins.map((plugin) => ({ ...plugin, config: { limits: [] } }));
    await user.click(await theSwitch());
    await screen.findByText(/orders-quota is off/);
    expect(api.objects.plugins).toMatchObject([{ enabled: false, config: { limits: [] } }]);
  });

  it("says why nothing changed", async () => {
    const { api, user } = openPortal("w/default/plugins");
    await theVersion();
    api.fail(request, 404, "This object does not exist.");
    await user.click(await theSwitch());
    expect(await screen.findByText("This object does not exist.")).toBeTruthy();
    expect((await theSwitch()).getAttribute("aria-checked")).toBe("true");
  });

  it.each([
    [true, "On"],
    [false, "Off"],
  ])("shows a switch that a viewer cannot use, when enabled is %s", async (enabled, state) => {
    const api = new FakeAdminApi();
    api.objects.plugins = api.objects.plugins.map((binding) => ({ ...binding, enabled }));
    api.signInAs({ name: "carol", administrator: false, roles: { default: "viewer" } });
    const { user } = openPortal("w/default/plugins", api);
    expect((await theSwitch()).getAttribute("aria-checked")).toBe(String(enabled));
    expect(screen.getByText(state)).toBeTruthy();
    await user.click(await theSwitch());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.objects.plugins).toMatchObject([{ enabled }]);
  });
});

describe("NewPage", () => {
  it("creates an object and opens it", async () => {
    const { api, user } = openPortal("w/default/services/+new");
    await user.type(await screen.findByLabelText("Name"), "billing");
    await user.type(screen.getByLabelText("Host"), "billing.internal");
    await user.click(screen.getByRole("button", { name: "Create" }));
    expect(await screen.findByRole("heading", { name: "billing" })).toBeTruthy();
    expect(screen.getByText(/billing is created/)).toBeTruthy();
    expect(lastBody(api)).toEqual({ name: "billing", host: "billing.internal" });
  });

  it("shows the problems on the fields and keeps the document", async () => {
    const { api, user } = openPortal("w/default/services/+new");
    const problems = [{ entity: "service/a", path: "host", message: "is not a host" }];
    api.fail("POST /v1/workspaces/default/services", 422, "The configuration is not valid.", problems);
    await user.type(await screen.findByLabelText("Name"), "a");
    await user.type(screen.getByLabelText("Host"), "!");
    await user.click(screen.getByRole("button", { name: "Create" }));
    expect(await screen.findByText("The configuration is not valid.")).toBeTruthy();
    expect(screen.getByLabelText("Host").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(screen.getByLabelText("Host"));
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("a");
  });

  it("goes to the message when no field is wrong", async () => {
    const { api, user } = openPortal("w/default/services/+new");
    api.fail("POST /v1/workspaces/default/services", 503, "The database does not answer.");
    await user.type(await screen.findByLabelText("Name"), "a");
    await user.type(screen.getByLabelText("Host"), "a.internal");
    await user.click(screen.getByRole("button", { name: "Create" }));
    const message = await screen.findByText("The database does not answer.");
    expect(document.activeElement?.contains(message)).toBe(true);
  });

  it("fills in the object that it was opened from", async () => {
    openPortal("w/default/routes/+new?service=orders");
    expect(((await screen.findByLabelText("Service")) as HTMLSelectElement).value).toBe("orders");
  });

  it("shows a generated key once", async () => {
    const { api, user } = openPortal("w/default/keys/+new?consumer=mobile-app");
    await user.type(await screen.findByLabelText("Name"), "second");
    expect(screen.queryByLabelText(/Sha256/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Create" }));
    expect(await screen.findByText("soaig_secret")).toBeTruthy();
    expect(lastBody(api)).toEqual({ consumer: "mobile-app", name: "second" });
    await user.click(screen.getByRole("button", { name: "I have copied it" }));
    expect(await screen.findByRole("heading", { name: "second" })).toBeTruthy();
    expect(screen.queryByText("soaig_secret")).toBeNull();
  });

  it("creates a plugin from the catalog, with its own settings", async () => {
    const { api, user } = openPortal("w/default/plugins/+new?route=orders");
    await user.click(await screen.findByRole("button", { name: /rate-limiting/ }));
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("orders-rate-limiting");
    await user.type(screen.getByLabelText("Limit"), "5");
    await user.click(screen.getByRole("button", { name: "Create" }));
    await screen.findByRole("heading", { name: "orders-rate-limiting" });
    expect(lastBody(api)).toEqual({
      name: "orders-rate-limiting",
      route: "orders",
      plugin: "rate-limiting",
      config: { limits: [{ window: "second", limit: 5 }] },
    });
  });

  it("tells the version of each plugin, and its author when it is known", async () => {
    openPortal("w/default/plugins/+new");
    expect(await screen.findByRole("button", { name: /rate-limiting.*0\.1\.0 · Soaig$/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /ping.*1\.0\.0$/ })).toBeTruthy();
  });

  it("shows the logo of a plugin as an image, and a plug for those without one", async () => {
    openPortal("w/default/plugins/+new");
    const card = async (name: RegExp) => await screen.findByRole("button", { name });
    const logo = MANIFESTS.find(({ name }) => name === "rate-limiting")?.logo ?? "";
    await waitFor(async () =>
      expect((await card(/rate-limiting/)).querySelector("img")?.getAttribute("src")).toBe(
        `data:image/svg+xml,${encodeURIComponent(logo)}`,
      ),
    );
    expect((await card(/ping/)).querySelector("img")).toBeNull();
    expect((await card(/ping/)).querySelector("svg.plugin-logo path")).toBeTruthy();
  });

  it("tells what a plugin is for, and where to report a problem", async () => {
    const { user } = openPortal("w/default/plugins/+new");
    await user.click(await screen.findByRole("button", { name: /rate-limiting/ }));
    expect(await screen.findByText("Tells the client when to come back.")).toBeTruthy();
    const link = screen.getByRole("link", { name: "Report a problem with rate-limiting" });
    expect(link.getAttribute("href")).toBe("https://github.com/soaig-org/soaig-core/issues");
  });

  it("only shows the scopes and the settings that a plugin has", async () => {
    const { user } = openPortal("w/default/plugins/+new");
    await user.click(await screen.findByRole("button", { name: /^ping/ }));
    expect(screen.getByLabelText(/Route/)).toBeTruthy();
    expect(screen.queryByLabelText(/Consumer/)).toBeNull();
    expect(screen.queryByText("Config")).toBeNull();
  });

  it.each([
    ["the usual priority of a plugin", /^rate-limiting/, "900"],
    ["nothing when a plugin tells none", /^ping/, ""],
  ])("shows %s in the empty field, without saving it", async (_, plugin, placeholder) => {
    const { user } = openPortal("w/default/plugins/+new");
    await user.click(await screen.findByRole("button", { name: plugin }));
    const priority = screen.getByLabelText<HTMLInputElement>(/^Priority/);
    expect(priority.placeholder).toBe(placeholder);
    expect(priority.value).toBe("");
  });

  it("shows what a route takes from its service in the empty fields, without saving it", async () => {
    const api = new FakeAdminApi();
    api.objects.services = [stored("orders", { host: "orders.internal", retries: 0, read_timeout: 9000 })];
    const { user } = openPortal("w/default/routes/+new", api);
    const retries = await screen.findByLabelText<HTMLInputElement>(/^Retries/);
    const readTimeout = screen.getByLabelText<HTMLInputElement>(/^Read timeout/);
    expect([retries.placeholder, readTimeout.placeholder]).toEqual(["2", "60000"]);
    await user.selectOptions(screen.getByLabelText("Service"), "orders");
    expect([retries.placeholder, readTimeout.placeholder]).toEqual(["0", "9000"]);
    await user.type(screen.getByLabelText("Name"), "patient");
    await user.click(screen.getByRole("button", { name: "Create" }));
    await screen.findByRole("heading", { name: "patient" });
    expect(lastBody(api)).toEqual({ name: "patient", service: "orders" });
  });

  it("shows the usual port of the protocol of a service", async () => {
    const { user } = openPortal("w/default/services/+new");
    const port = await screen.findByLabelText<HTMLInputElement>(/^Port/);
    expect(port.placeholder).toBe("80");
    await user.selectOptions(screen.getByLabelText("Protocol"), "https");
    expect(port.placeholder).toBe("443");
  });

  it.each([
    ["the limit of the gateways", ["10m", "10m"], true, "10485760"],
    ["no limit when the gateways differ", ["10m", "512k"], true, ""],
    ["no limit when a gateway does not tell it", ["10m", undefined], true, ""],
    ["no limit to those who may not read it", ["10m"], false, ""],
  ])("shows %s in the empty size of a body", async (_, limits, administrator, placeholder) => {
    const api = new FakeAdminApi();
    api.me = { name: "ada", administrator, roles: { default: "editor" } };
    api.settings.gateways = limits.map((value, i) => ({
      name: `gateway-${i}`,
      settings: value ? [{ name: "SOAIG_MAX_BODY_SIZE", value, changed: false, hidden: false }] : null,
    }));
    openPortal("w/default/services/+new", api);
    const size = await screen.findByLabelText<HTMLInputElement>(/^Max body size/);
    expect(size.placeholder).toBe(placeholder);
    expect(api.requests.includes("GET /v1/settings")).toBe(administrator);
  });
});

describe("EditPage", () => {
  it("shows the usual priority of a plugin once its own is emptied", async () => {
    const api = new FakeAdminApi();
    const config = { limits: [{ window: "day", limit: 5 }] };
    api.objects.plugins = api.objects.plugins.map((plugin) => ({ ...plugin, priority: 1100, config }));
    const { user } = openPortal("w/default/plugins/orders-quota", api);
    const priority = await screen.findByLabelText<HTMLInputElement>(/^Priority/);
    expect(priority.value).toBe("1100");
    await user.clear(priority);
    expect(priority.placeholder).toBe("900");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText(/orders-quota is saved/);
    expect(lastBody(api)).not.toHaveProperty("priority");
  });

  it("does not undo what someone else changed meanwhile", async () => {
    const { api, user } = openPortal("w/default/services/orders");
    await screen.findByLabelText("Host");
    api.objects.services = api.objects.services.map((service) => ({
      ...service,
      updated_at: "2026-12-21T12:00:01Z",
    }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/Someone changed this object/)).toBeTruthy();
    expect(api.requests).not.toContain("PUT /v1/workspaces/default/services/orders");
  });

  it("replaces the document", async () => {
    const { api, user } = openPortal("w/default/services/orders");
    const host = await screen.findByLabelText("Host");
    expect(screen.queryByLabelText("Name")).toBeNull();
    await user.clear(host);
    await user.type(host, "new.internal");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/orders is saved/)).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Save" })));
    expect(api.requests).toContain("PUT /v1/workspaces/default/services/orders");
    expect(lastBody(api)).toMatchObject({ name: "orders", host: "new.internal" });
    expect(lastBody(api)).not.toHaveProperty("id");
  });

  it("keeps the lines of the notes", async () => {
    const { api, user } = openPortal("w/default/services/orders");
    await user.type(await screen.findByLabelText(/^Notes/), "Ask Ada.{Enter}Then Grace.");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.objects.services[0]?.notes).toBe("Ask Ada.\nThen Grace."));
  });

  it("warns before closing the tab with unsaved changes", async () => {
    const { user } = openPortal("w/default/services/orders");
    const leave = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
    const host = await screen.findByLabelText("Host");
    expect(leave()).toBe(false);
    await user.type(host, "x");
    expect(leave()).toBe(true);
  });

  it("lists the objects that refer to this one", async () => {
    const { user } = openPortal("w/default/services/orders");
    await user.click(within(await screen.findByRole("navigation", { name: "Tabs" })).getByText("Routes"));
    const routes = (await screen.findByRole("heading", { name: "Routes" })).closest("section") as HTMLElement;
    expect(await within(routes).findByRole("link", { name: "orders" })).toBeTruthy();
    const create = within(routes).getByRole("link", { name: "New route" });
    expect(create.getAttribute("href")).toBe("/portal/w/default/routes/+new?service=orders");
  });

  it("keeps what is not saved while another tab is open", async () => {
    const { user } = openPortal("w/default/services/orders");
    await user.type(await screen.findByLabelText("Host"), "x");
    const tabs = within(screen.getByRole("navigation", { name: "Tabs" }));
    await user.click(tabs.getByRole("link", { name: "Plugins" }));
    expect(await screen.findByRole("link", { name: "Add a plugin" })).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: "Host" })).toBeNull();
    await user.click(tabs.getByRole("link", { name: "Settings" }));
    expect((screen.getByRole("textbox", { name: "Host" }) as HTMLInputElement).value).toBe(
      "orders.internalx",
    );
  });

  it("says that nothing refers to an object", async () => {
    openPortal("w/default/upstreams/pool?tab=services");
    expect(await screen.findByText("Nothing here yet")).toBeTruthy();
  });

  it("deletes after a confirmation", async () => {
    const { api, user } = openPortal("w/default/plugins/orders-quota");
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/that API becomes open/)).toBeTruthy();
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("orders-quota is deleted.")).toBeTruthy();
    expect(api.objects.plugins).toEqual([]);
    expect(location.pathname).toBe("/portal/w/default/plugins");
  });

  it("explains why an object cannot be deleted", async () => {
    const { api, user } = openPortal("w/default/services/orders");
    const problems = [{ entity: "route/orders", message: "service does not exist" }];
    api.fail(
      "DELETE /v1/workspaces/default/services/orders",
      422,
      "The configuration is not valid.",
      problems,
    );
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("orders is still used by:")).toBeTruthy();
    expect(screen.getByText("route/orders")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("says that an object does not exist", async () => {
    openPortal("w/default/services/unknown");
    expect(await screen.findByText("This object does not exist.")).toBeTruthy();
  });
});

describe("CodeButton", () => {
  it("shows the YAML and the call to the API, and copies them", async () => {
    const { user } = openPortal("w/default/consumers/mobile-app");
    await user.click(await screen.findByRole("button", { name: "Code" }));
    const panel = screen.getByRole("dialog", { name: "The same in code" });
    expect(panel.textContent).toContain("consumers:\n  - name: mobile-app");
    await user.click(within(panel).getByRole("button", { name: "curl" }));
    expect(panel.textContent).toContain("/v1/workspaces/default/consumers/mobile-app");
    await user.click(within(panel).getByRole("button", { name: "Copy" }));
    expect(await within(panel).findByText("Copied")).toBeTruthy();
    expect(await navigator.clipboard.readText()).toContain("curl -X PUT");
    fireEvent(panel, new Event("cancel", { cancelable: true }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows what is typed before it is saved", async () => {
    const { user } = openPortal("w/default/services/+new");
    await user.type(await screen.findByLabelText("Host"), "new.internal");
    await user.click(screen.getByRole("button", { name: "Code" }));
    expect(screen.getByRole("dialog").textContent).toContain("host: new.internal");
  });

  it("follows the form of the open tab", async () => {
    const { user } = openPortal("w/default/routes/orders?tab=plugins");
    await user.click(await screen.findByRole("link", { name: "orders-quota" }));
    await user.click(await screen.findByRole("button", { name: "Code" }));
    expect(screen.getByRole("dialog").textContent).toContain("plugins:\n  - name: orders-quota");
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    await user.click(screen.getByRole("link", { name: "All the plugins" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Code" })).toBeNull());
  });

  it("proposes to select the text without access to the clipboard", async () => {
    const { user } = openPortal("w/default/consumers/mobile-app");
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    await user.click(await screen.findByRole("button", { name: "Code" }));
    await user.click(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() => expect(screen.getByText("Select the text to copy it")).toBeTruthy());
  });
});
