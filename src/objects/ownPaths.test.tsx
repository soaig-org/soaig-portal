import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ProvidedObject } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

const provided = (name: string, fields: Record<string, unknown>): ProvidedObject => ({
  id: `provided-${name}`,
  workspace: "default",
  name,
  provided_by: "models",
  ...fields,
});

/** A workspace with a plugin on its own paths, and what it brings. */
function withModels(): FakeAdminApi {
  const api = new FakeAdminApi();
  const config = { providers: [{ provider: "openai" }] };
  api.objects.plugins.push(stored("models", { plugin: "llm", enabled: true, paths: ["/llm"], config }));
  api.provided = {
    services: [provided("openai", { protocol: "https", host: "api.openai.com", path: "/v1" })],
    routes: [provided("models", { service: "openai", paths: ["/llm"] })],
    plugins: [provided("models.guard", { plugin: "waf", route: "models" })],
  };
  return api;
}

const options = (field: HTMLElement) =>
  within(field)
    .getAllByRole("option")
    .map((o) => o.textContent);

describe("a new plugin that may have paths", () => {
  it("only asks for its paths and its settings", async () => {
    const { api, user } = openPortal("w/default/plugins/+new?plugin=llm");
    await user.type(await screen.findByLabelText("Paths"), "/llm{Enter}");
    expect(screen.queryByLabelText(/^Service/)).toBeNull();
    expect(screen.queryByLabelText("Format")).toBeNull();
    const provider = screen.getByLabelText("Provider");
    // The services that the plugin knows come first, and each name once.
    expect(options(provider)).toEqual(["Choose…", "openai", "orders"]);
    await user.selectOptions(provider, "openai");
    await user.click(screen.getByRole("button", { name: "Create" }));
    await screen.findByText(/llm is created/);
    expect(JSON.parse(api.bodies.at(-1) ?? "")).toEqual({
      name: "llm",
      plugin: "llm",
      paths: ["/llm"],
      config: { providers: [{ provider: "openai" }] },
    });
  });

  it("can run on a service instead", async () => {
    const { user } = openPortal("w/default/plugins/+new?plugin=llm");
    await user.click(await screen.findByRole("radio", { name: "On a service that you created" }));
    expect(screen.getByLabelText("Format")).toBeTruthy();
    expect(screen.getByLabelText(/^Service/)).toBeTruthy();
    expect(screen.queryByLabelText("Paths")).toBeNull();
    expect(screen.queryByLabelText("Provider")).toBeNull();
  });

  it("does not ask where it runs when it was opened from a route", async () => {
    openPortal("w/default/plugins/+new?plugin=llm&route=orders");
    expect(await screen.findByLabelText("Format")).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
  });
});

describe("a plugin with its own paths", () => {
  it("shows what it brings, and the plugins on its route", async () => {
    const api = withModels();
    api.objects.plugins.push(stored("quota", { plugin: "rate-limiting", route: "models", config: {} }));
    const { user } = openPortal("w/default/plugins/models", api);
    expect(await screen.findByRole("heading", { name: "Created by this plugin" })).toBeTruthy();
    expect(screen.getByRole("row", { name: "openai Service https://api.openai.com/v1" })).toBeTruthy();
    expect(screen.getByRole("row", { name: "models Route /llm" })).toBeTruthy();
    expect(screen.getByRole("row", { name: "models.guard Plugin waf" })).toBeTruthy();
    const tabs = within(screen.getByRole("navigation", { name: "Tabs" }));
    await user.click(tabs.getByRole("link", { name: "Plugins" }));
    expect(await screen.findByRole("link", { name: "quota" })).toBeTruthy();
    // It runs there too, and changes on its own page.
    expect(screen.getByText("On its own paths")).toBeTruthy();
  });

  it("is not on the list of the other places", async () => {
    openPortal("w/default/services/orders?tab=plugins", withModels());
    expect(await screen.findByRole("link", { name: "Add a plugin" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "models" })).toBeNull();
  });

  it("says what turning it off and deleting it changes", async () => {
    const list = openPortal("w/default/plugins", withModels());
    await list.user.click(await screen.findByRole("switch", { name: "Turn on models" }));
    expect(await screen.findByText(/The requests on its paths get a 503 answer/)).toBeTruthy();
    await list.user.click(screen.getAllByRole("link", { name: "models" })[0] as HTMLElement);
    await list.user.click(await screen.findByRole("button", { name: "Delete" }));
    expect(screen.getByText(/Its paths will get a 404 answer/)).toBeTruthy();
  });

  it.each(["services/openai", "routes/models"])(
    "is opened by the link to %s, which it brings",
    async (path) => {
      openPortal(`w/default/${path}`, withModels());
      expect(await screen.findByRole("heading", { name: "Created by this plugin" })).toBeTruthy();
    },
  );

  it("still tells when an object does not exist", async () => {
    openPortal("w/default/routes/unknown", withModels());
    expect(await screen.findByText("This object does not exist.")).toBeTruthy();
  });

  it.each([
    ["services", "https://api.openai.com/v1"],
    ["routes", "/llm"],
  ])("is named next to the %s that it brings", async (kind, details) => {
    openPortal(`w/default/${kind}`, withModels());
    const heading = await screen.findByRole("heading", { name: "Created by plugins" });
    const section = within(heading.closest("section") as HTMLElement);
    expect(section.getByText(details)).toBeTruthy();
    expect(section.getByRole("link", { name: "models" })).toBeTruthy();
  });

  it("offers its route to the other plugins", async () => {
    openPortal("w/default/plugins/+new?plugin=ping", withModels());
    expect(options(await screen.findByLabelText(/^Route/))).toEqual(["None", "orders", "models"]);
  });

  it("is on the path of its requests, after its guard", async () => {
    const { user } = openPortal("w/default/plugins", withModels());
    await user.selectOptions(await screen.findByLabelText("Route"), "models");
    const links = screen.getAllByRole("link").map((link) => link.getAttribute("aria-label"));
    expect(links.filter((label) => label?.includes(": "))).toEqual(["waf: models.guard", "llm: models"]);
  });

  it("tells which keys the gateways do not find", async () => {
    const api = withModels();
    api.activity.missing_secrets = [
      { workspace: "default", name: "openai" },
      { workspace: "default", name: "other" },
      { workspace: "staging", name: "openai" },
    ];
    const { user } = openPortal("w/default/plugins", api);
    expect(await screen.findByText("$SOAIG_SECRETS_DIR/default/other")).toBeTruthy();
    expect(screen.queryByText("$SOAIG_SECRETS_DIR/staging/openai")).toBeNull();
    await user.click(screen.getAllByRole("link", { name: "models" })[0] as HTMLElement);
    expect(await screen.findByText("$SOAIG_SECRETS_DIR/default/openai")).toBeTruthy();
    await waitFor(() => expect(screen.queryByText("$SOAIG_SECRETS_DIR/default/other")).toBeNull());
  });
});
