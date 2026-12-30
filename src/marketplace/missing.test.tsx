import { screen, waitFor, within } from "@testing-library/react";
import { expect, it } from "vitest";
import type { OfferedPlugin } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

const READER = { name: "alice", administrator: false, roles: { "*": "editor" } } as const;

const offer = (name: string): OfferedPlugin => ({
  name,
  summary: "",
  category: "security",
  author: "Soaig",
  license: "Apache-2.0",
  repository: "https://github.com/soaig-org/soaig-marketplace",
  third_party: false,
  installed: null,
  versions: [
    { version: "9.0.0", soaig: ">=2.0.0", problem: "it works later" },
    { version: "0.3.0", soaig: ">=0.6.0" },
  ],
});

function lightImage(...missing: string[]) {
  const api = new FakeAdminApi();
  api.missing = missing;
  api.offers = [offer("waf"), offer("geoip")];
  return api;
}

const panel = async () =>
  within((await screen.findByText("Plugins are missing")).closest("[role=alert]") as HTMLElement);

it("installs every plugin that an update took out of the image", async () => {
  const { api, user } = openPortal("", lightImage("waf", "geoip"));
  expect(await screen.findByText("Plugins are missing: waf, geoip.")).toBeTruthy();
  await user.click(screen.getByRole("link", { name: "Install them" }));
  expect((await panel()).getAllByText("0.3.0")).toHaveLength(2);
  expect(screen.queryByText("Plugins are missing: waf, geoip.")).toBeNull();
  await user.click((await panel()).getByRole("button", { name: "Install them" }));
  expect(await screen.findByText("Installed: waf, geoip.")).toBeTruthy();
  await waitFor(() => expect(screen.queryByText("Plugins are missing")).toBeNull());
  expect(api.installed.map(({ name, version }) => `${name} ${version}`)).toEqual([
    "waf 0.3.0",
    "geoip 0.3.0",
  ]);
});

it("keeps what is installed when another one fails, and starts again from there", async () => {
  const api = lightImage("waf", "geoip");
  api.fail("PUT /v1/installed-plugins/geoip", 502, "The marketplace does not answer.");
  const { user } = openPortal("marketplace", api);
  await user.click((await panel()).getByRole("button", { name: "Install them" }));
  expect(await screen.findByText("Installed: waf.")).toBeTruthy();
  await waitFor(async () => expect((await panel()).queryByText("waf")).toBeNull());
  expect((await panel()).getByText("The marketplace does not answer.")).toBeTruthy();
  await user.click((await panel()).getByRole("button", { name: "Install them" }));
  expect(await screen.findByText("Installed: geoip.")).toBeTruthy();
});

it("says which plugin the marketplace does not have", async () => {
  openPortal("marketplace", lightImage("mock"));
  expect((await panel()).getByText("not in the marketplace, send it as a file")).toBeTruthy();
  expect((await panel()).queryByRole("button")).toBeNull();
});

it("sends the others to an administrator", async () => {
  const api = lightImage("waf");
  api.me = { ...READER };
  openPortal("", api);
  expect(await screen.findByText(/Ask an administrator to install them\./)).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Install them" })).toBeNull();
});

it("leads to the marketplace from a page that needs a plugin", async () => {
  const api = lightImage("waf");
  const { user } = openPortal("security", api);
  await user.click(await screen.findByRole("link", { name: "Install the plugin waf" }));
  expect(await screen.findByRole("button", { name: "Install waf" })).toBeTruthy();
});

it("tells who may install the plugin that a page needs", async () => {
  const api = lightImage("waf");
  api.me = { ...READER };
  openPortal("security", api);
  expect(await screen.findByText("Ask an administrator to install the plugin waf.")).toBeTruthy();
});
