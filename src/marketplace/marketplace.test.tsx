import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import type { OfferedPlugin } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

const SOAIG = ">=0.6.0 <1.0.0";
const WARNING = /This plugin comes from a third party/;

function offer(name: string, fields: Partial<OfferedPlugin> = {}): OfferedPlugin {
  return {
    name,
    summary: `What ${name} does.`,
    category: "traffic",
    author: "Soaig",
    license: "Apache-2.0",
    repository: "https://github.com/soaig-org/soaig-core",
    third_party: false,
    installed: null,
    versions: [{ version: "1.0.0", soaig: SOAIG }],
    ...fields,
  };
}

const translator = offer("translator", {
  author: "Ada",
  repository: "https://github.com/ada/translator",
  third_party: true,
  versions: [
    { version: "2.0.0", soaig: ">=2.0.0", problem: "it works later" },
    { version: "1.1.0", soaig: SOAIG },
    { version: "1.0.0", soaig: SOAIG },
  ],
});

function marketplace(...offers: OfferedPlugin[]) {
  const api = new FakeAdminApi();
  api.offers = offers;
  return api;
}

/** Installs a version without the portal. */
function install(api: FakeAdminApi, name: string, version: string) {
  const { repository = "https://github.com/ada/gone", third_party = true } =
    api.offers.find((plugin) => plugin.name === name) ?? {};
  api.installed.push({
    name,
    version,
    repository,
    third_party,
    installed_at: "2026-12-21T12:00:00Z",
    uploaded_by: null,
    workspaces: null,
  });
}

const row = async (name: string) =>
  within(
    (await screen.findByRole("rowheader", { name: new RegExp(`^${name}`) })).closest("tr") as HTMLElement,
  );

it("installs a plugin of a third party, after a warning", async () => {
  const { api, user } = openPortal("marketplace", marketplace(translator));
  expect((await row("translator")).getByText("Third party")).toBeTruthy();
  expect((await row("translator")).getByText("Ada")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Install translator" }));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText(WARNING)).toBeTruthy();
  const version = dialog.getByLabelText("Version") as HTMLSelectElement;
  expect([...version.options].map(({ text }) => text)).toEqual(["1.1.0", "1.0.0"]);
  await user.selectOptions(version, "1.0.0");
  await user.click(dialog.getByRole("button", { name: "Install" }));
  expect(await screen.findByText(/translator 1\.0\.0 is installed/)).toBeTruthy();
  expect(api.bodies).toEqual(['{"version":"1.0.0"}']);
  expect((await row("translator")).getByText("1.1.0 available")).toBeTruthy();
});

it("tells which version the image already has, and does not warn about an official plugin", async () => {
  const { user } = openPortal("marketplace", marketplace(offer("waf"), offer("other")));
  expect((await row("waf")).getByText("In the image of the gateways")).toBeTruthy();
  expect((await row("waf")).getByText("0.1.0")).toBeTruthy();
  expect((await row("other")).queryByText(/In the image/)).toBeNull();
  await user.click(screen.getByRole("button", { name: "Change version of waf" }));
  const dialog = within(screen.getByRole("dialog", { name: "Change version of waf" }));
  expect(screen.queryByText(WARNING)).toBeNull();
  expect((dialog.getByRole("button", { name: "Change version" }) as HTMLButtonElement).disabled).toBe(false);
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("lists the plugins of the image as installed, offered by the marketplace or not", async () => {
  openPortal("marketplace", marketplace(offer("waf"), offer("other")));
  await row("waf");
  const group = (name: string) =>
    within(screen.getByRole("rowheader", { name }).closest("tbody") as HTMLElement);
  expect(group("Installed").getByRole("rowheader", { name: /^waf/ })).toBeTruthy();
  expect(group("Available").getAllByRole("rowheader")).toHaveLength(2);
  expect((await row("rate-limiting")).getByText("Soaig")).toBeTruthy();
  expect((await row("rate-limiting")).queryByRole("button")).toBeNull();
});

it("proposes the update of a plugin of the image", async () => {
  const versions = ["0.2.0", "0.1.0"].map((version) => ({ version, soaig: SOAIG }));
  openPortal("marketplace", marketplace(offer("waf", { versions })));
  expect((await row("waf")).getByText("0.2.0 available")).toBeTruthy();
  expect((await row("waf")).getByRole("button", { name: "Update waf" })).toBeTruthy();
});

it("still shows the marketplace when the plugins of the image cannot be read", async () => {
  const api = marketplace(translator);
  api.fail("GET /v1/plugins", 500, "The control plane failed.");
  openPortal("marketplace", api);
  expect(await row("translator")).toBeTruthy();
  expect(screen.getByText("The control plane failed.")).toBeTruthy();
});

it("shows what the catalog says of a plugin before its installation", async () => {
  const logo = '<svg xmlns="http://www.w3.org/2000/svg"/>';
  const described = offer("translator", {
    description: "Speaks French.",
    issues: "https://example.com/issues",
    logo,
  });
  const { user } = openPortal("marketplace", marketplace(described, offer("other")));
  const translator = await row("translator");
  await user.click(translator.getByText("More about translator"));
  expect(translator.getByText("Speaks French.")).toBeTruthy();
  expect(
    translator.getByRole("link", { name: "Report a problem with translator" }).getAttribute("href"),
  ).toBe("https://example.com/issues");
  expect(document.querySelector("tr img.plugin-logo")?.getAttribute("src")).toContain("data:image/svg+xml,");
  expect((await row("other")).queryByText("More about other")).toBeNull();
});

it("keeps the plugins of a category", async () => {
  const api = marketplace(offer("translator"), offer("guard", { category: "security" }), offer("cache"));
  api.manifests = [];
  install(api, "translator", "1.0.0");
  const { user } = openPortal("marketplace", api);
  await row("translator");
  const filter = within(screen.getByRole("group", { name: "Category" }));
  expect(filter.getAllByRole("button").map(({ textContent }) => textContent)).toEqual([
    "All of them 3",
    "security 1",
    "traffic 2",
  ]);
  await user.click(filter.getByRole("button", { name: "security 1" }));
  expect(filter.getByRole("button", { name: "security 1" }).getAttribute("aria-pressed")).toBe("true");
  expect(await row("guard")).toBeTruthy();
  expect(screen.queryByRole("rowheader", { name: /^(translator|cache|Installed)/ })).toBeNull();
  await user.click(filter.getByRole("button", { name: "All of them 3" }));
  expect(await row("translator")).toBeTruthy();
});

it("has no filter for a single category", async () => {
  const api = marketplace(translator);
  api.manifests = [];
  openPortal("marketplace", api);
  await row("translator");
  expect(screen.queryByRole("group", { name: "Category" })).toBeNull();
});

it("shows every plugin again once the category has none left", async () => {
  const api = marketplace(offer("translator"));
  api.manifests = [];
  install(api, "guard", "1.0.0");
  const { user } = openPortal("marketplace", api);
  await row("guard");
  await user.click(screen.getByRole("button", { name: "other 1" }));
  expect(screen.queryByRole("rowheader", { name: /^translator/ })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Uninstall guard" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Uninstall" }));
  expect(await row("translator")).toBeTruthy();
});

it("does not follow an address that could run a script", async () => {
  openPortal("marketplace", marketplace(offer("translator", { issues: "javascript:alert(1)" })));
  expect((await row("translator")).queryByRole("link", { name: /Report a problem/ })).toBeNull();
});

it("updates a plugin to the newest version that works here", async () => {
  const api = marketplace(translator);
  install(api, "translator", "1.0.0");
  const { user } = openPortal("marketplace", api);
  await user.click(await screen.findByRole("button", { name: "Update translator" }));
  const dialog = within(screen.getByRole("dialog"));
  expect((dialog.getByLabelText("Version") as HTMLSelectElement).value).toBe("1.1.0");
  await user.click(dialog.getByRole("button", { name: "Change version" }));
  expect(await screen.findByRole("button", { name: "Change version of translator" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Update translator" })).toBeNull();
});

it("changes the version, and shows what refuses it", async () => {
  const api = marketplace(translator);
  install(api, "translator", "1.0.0");
  api.fail("PUT /v1/installed-plugins/translator", 422, "The configuration is not valid.", [
    { entity: "shop/plugin/french", path: "config", message: "missing property 'language'" },
  ]);
  const { user } = openPortal("marketplace", api);
  await user.click(await screen.findByRole("button", { name: "Update translator" }));
  const dialog = within(screen.getByRole("dialog"));
  const change = dialog.getByRole("button", { name: "Change version" }) as HTMLButtonElement;
  await user.click(change);
  expect(await dialog.findByText("shop/plugin/french")).toBeTruthy();
  expect(api.installed[0]?.version).toBe("1.0.0");
  await user.selectOptions(dialog.getByLabelText("Version"), "1.0.0");
  expect(change.disabled).toBe(true);
  await user.selectOptions(dialog.getByLabelText("Version"), "1.1.0");
  await user.click(change);
  expect(await screen.findByText(/translator 1\.1\.0 is installed/)).toBeTruthy();
  expect(screen.queryByText(/^\S+ available$/)).toBeNull();
});

it("uninstalls a plugin, or shows what uses it", async () => {
  const api = marketplace(translator);
  install(api, "translator", "1.1.0");
  api.fail("DELETE /v1/installed-plugins/translator", 422, "The configuration is not valid.", [
    { entity: "shop/plugin/french", path: "plugin", message: 'unknown plugin "translator"' },
  ]);
  const { user } = openPortal("marketplace", api);
  await user.click(await screen.findByRole("button", { name: "Uninstall translator" }));
  const confirm = within(screen.getByRole("dialog")).getByRole("button", { name: "Uninstall" });
  await user.click(confirm);
  expect(await screen.findByText("translator is still used by:")).toBeTruthy();
  expect(document.activeElement).not.toBe(screen.getByRole("heading", { level: 1, hidden: true }));
  expect(screen.getByText("shop/plugin/french")).toBeTruthy();
  await user.click(confirm);
  expect(await screen.findByText("translator is uninstalled.")).toBeTruthy();
  expect(await screen.findByRole("button", { name: "Install translator" })).toBeTruthy();
});

it("says why a version must not be used, installed or not", async () => {
  const withdrawn = { version: "1.0.0", soaig: SOAIG, problem: "it is withdrawn: it leaks the keys" };
  const later = {
    version: "3.0.0",
    soaig: ">=2.0.0",
    problem: "unsupported version of Soaig: it works with >=2.0.0, not 0.6.0",
  };
  const api = marketplace(
    offer("leaky", { versions: [{ version: "1.0.1", soaig: SOAIG }, withdrawn] }),
    offer("later", { versions: [later] }),
  );
  install(api, "leaky", "1.0.0");
  openPortal("marketplace", api);
  expect((await row("leaky")).getByText("This version is withdrawn: it leaks the keys")).toBeTruthy();
  expect((await row("leaky")).getByText("1.0.1 available")).toBeTruthy();
  expect((await row("later")).getByText(/works with Soaig >=2\.0\.0, and the control plane/)).toBeTruthy();
  expect((await row("later")).queryByRole("button")).toBeNull();
});

it.each([
  [409, "SOAIG_MARKETPLACE is off: this control plane installs no plugin."],
  [502, "The control plane cannot read the marketplace. Its log says why."],
])("still manages the installed plugins when the marketplace answers %d", async (status, message) => {
  const api = marketplace();
  install(api, "gone", "1.0.0");
  api.fail("GET /v1/marketplace", status, message);
  openPortal("marketplace", api);
  expect(await screen.findByText(message)).toBeTruthy();
  expect((await row("gone")).getByText("github.com/ada/gone")).toBeTruthy();
  expect((await row("gone")).getAllByRole("button")).toHaveLength(1);
});

it("tells when the marketplace is empty", async () => {
  openPortal("marketplace", marketplace());
  expect(await screen.findByText("The marketplace has no plugin yet")).toBeTruthy();
});

it("shows why the installed plugins cannot be read", async () => {
  const api = marketplace(translator);
  api.fail("GET /v1/installed-plugins", 500, "The control plane failed.");
  openPortal("marketplace", api);
  expect(await screen.findByText("The control plane failed.")).toBeTruthy();
  expect(screen.queryByText("Loading…")).toBeNull();
});

it("shows everything to who is not an administrator, and offers no change", async () => {
  const api = marketplace(translator, offer("waf"));
  install(api, "translator", "1.0.0");
  api.signInAs({ name: "demo", administrator: false, roles: { "*": "viewer" } });
  const { user } = openPortal("fleet", api);
  await user.click(await screen.findByRole("link", { name: "Marketplace" }));
  expect((await row("translator")).getByText("1.1.0 available")).toBeTruthy();
  expect(await row("waf")).toBeTruthy();
  expect(screen.getByText("Only an administrator installs plugins.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Install|Uninstall|Change|Send/ })).toBeNull();
});

it("is one click away from the choice of a plugin, for an administrator", async () => {
  const { user } = openPortal("w/default/plugins/+new");
  await user.click(await screen.findByRole("link", { name: "Find other plugins in the marketplace" }));
  expect(await screen.findByRole("heading", { name: "Marketplace" })).toBeTruthy();
});

it("is linked from the audit log", async () => {
  const api = marketplace();
  api.auditLog = [
    {
      id: 1,
      at: "2026-12-21T12:00:00Z",
      author: "bob",
      action: "create",
      kind: "installed_plugin",
      name: "translator",
    },
  ];
  openPortal("audit", api);
  const link = await screen.findByRole("link", { name: "installed_plugin/translator" });
  expect(link.getAttribute("href")).toBe("/portal/marketplace");
});

it("links each plugin to its source code, in the version that it shows", async () => {
  const at = (commit: string) => `https://github.com/soaig-org/soaig-marketplace/tree/${commit}/plugins/ban`;
  const ban = offer("ban", {
    versions: [
      { version: "1.1.0", soaig: SOAIG, source: at("new") },
      { version: "1.0.0", soaig: SOAIG, source: at("old") },
    ],
  });
  const api = marketplace(ban, offer("geoip", { versions: ban.versions }), translator);
  install(api, "ban", "1.0.0");
  install(api, "gone", "1.0.0");
  const cors = "https://github.com/soaig-org/soaig-core/tree/main/plugins/cors";
  api.manifests = [
    { name: "cors", version: "0.2.2", source: cors, schema: {} },
    { name: "odd", version: "1.0.0", source: "javascript:alert(1)", schema: {} },
  ];
  openPortal("marketplace", api);
  const link = async (name: string) =>
    (await row(name)).queryByRole("link", { name: `Source code of ${name}` })?.getAttribute("href");
  expect(await link("ban")).toBe(at("old"));
  expect(await link("geoip")).toBe(at("new"));
  expect(await link("cors")).toBe(cors);
  expect(await link("translator")).toBe("https://github.com/ada/translator");
  expect(await link("gone")).toBe("https://github.com/ada/gone");
  expect(await link("odd")).toBeUndefined();
});
