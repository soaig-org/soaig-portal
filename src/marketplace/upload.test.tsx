import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { expect, it, onTestFinished } from "vitest";
import type { InstalledPlugin, PluginManifest, Setting } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { MANIFESTS } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";
import { acceptanceOf } from "./acceptance";

const ARCHIVE = new File(["x"], "greeter.tar.gz", { type: "application/gzip" });
const REFUSED = /These gateways refuse the plugins that nobody certified/;

const setting = (value: string): Setting[] => [
  { name: "SOAIG_PLUGINS", value, changed: true, hidden: false },
];

function withPlugins(plugins: string) {
  const api = new FakeAdminApi();
  api.settings.gateways = [{ name: "gateway-1", settings: setting(plugins) }];
  return api;
}

function greeter(fields: Partial<InstalledPlugin> = {}): InstalledPlugin {
  return {
    name: "greeter",
    version: "0.1.0",
    repository: "",
    third_party: true,
    installed_at: "2026-12-21T12:00:00Z",
    uploaded_by: "ada",
    workspaces: ["staging"],
    ...fields,
  };
}

async function open(user: UserEvent, action: string) {
  await user.click(await screen.findByRole("button", { name: action }));
  return within(screen.getByRole("dialog"));
}

const row = async (name: RegExp) =>
  within((await screen.findByRole("rowheader", { name })).closest("tr") as HTMLElement);

it("sends a plugin to a workspace, after a warning", async () => {
  const { api, user } = openPortal("marketplace", withPlugins("bundled,installed,uploaded"));
  const dialog = await open(user, "Send a plugin");
  expect(dialog.getByText("This plugin is not certified.")).toBeTruthy();
  const send = dialog.getByRole("button", { name: "Send" }) as HTMLButtonElement;
  await user.upload(dialog.getByLabelText("Package of the plugin"), ARCHIVE);
  expect(await dialog.findByText(/This file holds greeter 0\.1\.0\./)).toBeTruthy();
  expect(api.installed).toEqual([]);
  expect(send.disabled).toBe(true);
  await user.click(dialog.getByLabelText(/I have read this code/));
  await user.click(dialog.getByLabelText("default"));
  await user.click(dialog.getByLabelText("staging"));
  await user.click(dialog.getByLabelText("default"));
  expect(await dialog.findByText("These gateways accept it: gateway-1")).toBeTruthy();
  await user.click(send);

  expect(await screen.findByText(/greeter 0\.1\.0 is sent/)).toBeTruthy();
  expect(api.requests).toContain("POST /v1/installed-plugins?dry_run=true");
  expect(api.requests).toContain("POST /v1/installed-plugins?workspace=staging");
  const plugin = await row(/greeter/);
  expect(plugin.getByRole("img", { name: "Not certified" })).toBeTruthy();
  expect(plugin.getByText("sent by ada")).toBeTruthy();
  expect(plugin.getByText("Only for staging")).toBeTruthy();
});

it("tells which gateways refuse it, and what to change", async () => {
  const { user } = openPortal("marketplace", withPlugins("bundled"));
  const dialog = await open(user, "Send a plugin");
  expect(dialog.queryByText(REFUSED)).toBeNull();
  await user.click(dialog.getByLabelText("All the workspaces"));
  expect(await dialog.findByText(REFUSED)).toBeTruthy();
  expect(dialog.getByText("SOAIG_PLUGINS=bundled,uploaded")).toBeTruthy();
  await user.click(dialog.getByLabelText("Some workspaces, to try it"));
  expect(dialog.queryByText(REFUSED)).toBeNull();
  await user.click(dialog.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("tells when no gateway serves the workspaces", async () => {
  const { user } = openPortal("marketplace");
  const dialog = await open(user, "Send a plugin");
  await user.click(dialog.getByLabelText("All the workspaces"));
  expect(await dialog.findByText("No gateway serves these workspaces yet.")).toBeTruthy();
});

it("shows what is wrong with a file, then takes another one", async () => {
  const api = new FakeAdminApi();
  const problem = { path: "package", message: "the package has no plugin.yaml" };
  api.fail("POST /v1/installed-plugins?dry_run=true", 422, "The configuration is not valid.", [problem]);
  const { user } = openPortal("marketplace", api);
  const dialog = await open(user, "Send a plugin");
  const file = dialog.getByLabelText("Package of the plugin");
  await user.upload(file, ARCHIVE);
  expect(await dialog.findByText("The folder of the plugin has no plugin.yaml.")).toBeTruthy();
  await user.upload(file, ARCHIVE);
  expect(await dialog.findByText(/This file holds greeter/)).toBeTruthy();
  expect(dialog.queryByText(/has no plugin\.yaml/)).toBeNull();
});

it("replaces a plugin, which keeps its workspaces", async () => {
  const api = new FakeAdminApi();
  api.installed = [greeter()];
  api.package = { name: "other", version: "1.0.0" };
  const { user } = openPortal("marketplace", api);
  const dialog = await open(user, "Replace greeter");
  expect(dialog.queryByText("Who may use it")).toBeNull();
  const file = dialog.getByLabelText("Package of the plugin");
  await user.upload(file, ARCHIVE);
  expect(await dialog.findByText("This file holds the plugin other, not greeter.")).toBeTruthy();

  api.package = { name: "greeter", version: "0.2.0" };
  await user.upload(file, ARCHIVE);
  expect(await dialog.findByText(/It replaces the version 0\.1\.0\./)).toBeTruthy();
  await user.click(dialog.getByLabelText(/I have read this code/));
  api.fail("POST /v1/installed-plugins?", 422, "The configuration is not valid.", [
    { entity: "staging/plugin/hello", path: "config", message: "missing property 'language'" },
  ]);
  await user.click(dialog.getByRole("button", { name: "Send" }));
  expect(await dialog.findByText("staging/plugin/hello")).toBeTruthy();
  await user.click(dialog.getByRole("button", { name: "Send" }));
  expect(await screen.findByText(/greeter 0\.2\.0 is sent/)).toBeTruthy();
  expect(api.installed).toEqual([greeter({ version: "0.2.0" })]);
});

it("opens a plugin to every workspace, or to none", async () => {
  const api = new FakeAdminApi();
  api.installed = [greeter()];
  const { user } = openPortal("marketplace", api);
  let dialog = await open(user, "Workspaces of greeter");
  expect((dialog.getByLabelText("staging") as HTMLInputElement).checked).toBe(true);
  await user.click(dialog.getByLabelText("All the workspaces"));
  await user.click(dialog.getByRole("button", { name: "Save" }));
  expect(await (await row(/greeter/)).findByText("For all the workspaces")).toBeTruthy();
  expect(api.bodies).toEqual(['{"workspaces":["*"]}']);

  dialog = await open(user, "Workspaces of greeter");
  await user.click(dialog.getByLabelText("Some workspaces, to try it"));
  api.fail("PUT /v1/installed-plugins/greeter/workspaces", 422, "The configuration is not valid.");
  await user.click(dialog.getByRole("button", { name: "Save" }));
  expect(await dialog.findByText("The configuration is not valid.")).toBeTruthy();
  await user.click(dialog.getByRole("button", { name: "Save" }));
  expect(await (await row(/greeter/)).findByText("For no workspace yet")).toBeTruthy();
});

it("is only proposed in its workspaces, with the warning", async () => {
  const api = new FakeAdminApi();
  const name = "greeter";
  // The Admin API gives an empty category for a plugin without one.
  MANIFESTS.push({ name, version: "0.1.0", category: "" } as PluginManifest);
  onTestFinished(() => void MANIFESTS.pop());
  api.installed = [greeter({ name })];
  openPortal("w/staging/plugins/+new", api);
  const card = await screen.findByRole("button", { name: new RegExp(`^Not certified *${name}`) });
  expect(card).toBeTruthy();
  expect(screen.getByRole("heading", { name: "other" })).toBeTruthy();
});

it("is hidden from the other workspaces", async () => {
  const api = new FakeAdminApi();
  const [manifest, other] = MANIFESTS;
  api.installed = [greeter({ name: manifest?.name })];
  openPortal("w/default/plugins/+new", api);
  expect(await screen.findByRole("button", { name: new RegExp(`^${other?.name}`) })).toBeTruthy();
  await expect.poll(() => screen.queryByText(manifest?.name ?? "")).toBeNull();
});

it("knows the gateways of the clusters", () => {
  const settings = {
    control_plane: [],
    gateways: [
      { name: "all", settings: setting("bundled, uploaded") },
      { name: "shop", cluster: "shops", settings: setting("bundled") },
      { name: "older", cluster: "shops", settings: null },
      { name: "idle", cluster: "nothing", settings: null },
    ],
  };
  const clusters = [
    { name: "shops", workspaces: ["shop"], data_planes: 2 },
    { name: "nothing", workspaces: [], data_planes: 1 },
  ];
  const names = (workspaces: string[] | null) => {
    const { accepting, refusing } = acceptanceOf(settings, clusters, workspaces);
    return [accepting, refusing];
  };
  expect(names(["shop"])).toEqual([["all"], ["shop", "older"]]);
  expect(names(["default"])).toEqual([["all"], []]);
  expect(names(null)).toEqual([["all"], ["shop", "older"]]);
  expect(names([])).toEqual([[], []]);
});
