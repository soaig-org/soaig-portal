import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StoredObject } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";
import { isActive, modeOf } from "./underAttack";

const NOW = "2026-12-24T10:00:00.000Z";

beforeEach(() => void vi.spyOn(Date, "now").mockReturnValue(Date.parse(NOW)));
afterEach(() => void vi.restoreAllMocks());

const mode = (config: object = {}, fields: Partial<StoredObject> = {}) =>
  stored("shield", { plugin: "under-attack", config, ...fields });

function withPlugins(...plugins: StoredObject[]) {
  const api = new FakeAdminApi();
  api.workspaces = ["default"];
  api.objects.plugins = plugins;
  return api;
}

/** What the page saved last. */
const lastSaved = (api: FakeAdminApi) => JSON.parse(api.bodies.at(-1) ?? "{}");
const button = (name: string) => screen.findByRole("button", { name });

describe("isActive", () => {
  it.each<[string, StoredObject, boolean]>([
    ["before its end", mode({ ends_at: "2026-12-24T10:00:01Z" }), true],
    ["at its end", mode({ ends_at: NOW }), false],
    ["without end", mode(), true],
    ["without settings", mode(undefined, { config: undefined }), true],
    ["turned off", mode({}, { enabled: false }), false],
    ["when it is another plugin", stored("limit", { plugin: "rate-limiting" }), false],
  ])("tells it %s", (_, plugin, active) => {
    expect(isActive(plugin)).toBe(active);
  });
});

describe("modeOf", () => {
  it("only finds the one of the whole workspace", () => {
    const whole = mode();
    const others = [
      mode({}, { route: "orders" }),
      mode({}, { service: "orders" }),
      mode({}, { workspace: "shop" }),
    ];
    expect(modeOf([...others, whole], "default")).toBe(whole);
    expect(modeOf(others, "default")).toBeUndefined();
  });
});

describe("the mode under attack", () => {
  it("starts for an hour, then shows until when", async () => {
    const { api, user } = openPortal("security?workspace=default", withPlugins());
    await user.click(await button("Under attack…"));
    const dialog = within(screen.getByRole("dialog"));
    expect(
      dialog.getByText(/^10 requests in 10 seconds and 5 at the same time .* and 100 in a/),
    ).toBeTruthy();
    await user.click(dialog.getByRole("button", { name: "Turn on" }));

    const notice = within(await screen.findByRole("alert"));
    expect(notice.getByText("The mode “under attack” is on in default")).toBeTruthy();
    expect(notice.getByText(/^It stops by itself: Dec 24, 2026/)).toBeTruthy();
    expect(api.requests).toContain("POST /v1/workspaces/default/plugins");
    expect(lastSaved(api)).toEqual({
      name: "under-attack",
      plugin: "under-attack",
      enabled: true,
      config: { ends_at: "2026-12-24T11:00:00.000Z", refuse: false },
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("button", { name: "Under attack…" })).toBeNull();
  });

  it("starts again with the settings that it had", async () => {
    const past = mode(
      { ends_at: "2026-12-01T00:00:00Z", requests: 30, never: ["192.0.2.7"] },
      { enabled: false },
    );
    const { api, user } = openPortal("security", withPlugins(past));
    await user.click(await button("Under attack…"));
    expect(screen.getByText(/^30 requests in 10 seconds/)).toBeTruthy();
    await user.selectOptions(screen.getByLabelText("It stops by itself"), "In 15 minutes");
    await user.selectOptions(screen.getByLabelText("Clients without a key"), "Refuse them all");
    expect(screen.getByText("Every request without a key gets a 503 answer.")).toBeTruthy();
    await user.click(await button("Turn on"));
    await screen.findByRole("alert");
    expect(api.requests).toContain("PUT /v1/workspaces/default/plugins/shield");
    expect(lastSaved(api)).toMatchObject({
      name: "shield",
      enabled: true,
      config: { ends_at: "2026-12-24T10:15:00.000Z", refuse: true, requests: 30, never: ["192.0.2.7"] },
    });
  });

  it("keeps the window open when it cannot start", async () => {
    const api = withPlugins();
    api.fail("POST /v1/workspaces/default/plugins", 409, "This name is taken.");
    const { user } = openPortal("security", api);
    await user.click(await button("Under attack…"));
    await user.click(await button("Turn on"));
    expect(await screen.findByText("This name is taken.")).toBeTruthy();
    await user.click(await button("Cancel"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("counts the refused requests, goes on for an hour more, then stops", async () => {
    const api = withPlugins(mode({ ends_at: "2026-12-24T10:30:00Z", total: 50 }));
    api.findings.counts = [
      {
        workspace: "default",
        route: "orders",
        at: "2026-12-20T13:00:00Z",
        finding: "under_attack",
        refused: true,
        requests: 18204,
      },
    ];
    const { user } = openPortal("security", api);
    expect(await screen.findByText(/Requests without a key refused in 24 hours: 18,204\./)).toBeTruthy();
    // They are not attacks one by one.
    expect(screen.queryByRole("table")).toBeNull();

    await user.click(await button("One hour more"));
    await waitFor(() =>
      expect(lastSaved(api).config).toEqual({ ends_at: "2026-12-24T11:30:00.000Z", total: 50 }),
    );
    await waitFor(async () => expect((await button("Stop")).hasAttribute("disabled")).toBe(false));
    await user.click(await button("Stop"));
    expect(await button("Under attack…")).toBeTruthy();
    expect(lastSaved(api)).toMatchObject({ enabled: false, config: { total: 50 } });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("tells when it has no end, and what it covers", async () => {
    openPortal("security", withPlugins(mode({}, { route: "orders" })));
    expect(await screen.findByText("The mode “under attack” is on in default/orders")).toBeTruthy();
    expect(screen.getByText(/^It stays until somebody stops it\./)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "One hour more" })).toBeNull();
    // The rest of the workspace may still need it.
    expect(await button("Under attack…")).toBeTruthy();
  });

  it("is only shown to who may only read", async () => {
    const api = withPlugins(mode());
    api.signInAs({ name: "eve", administrator: false, roles: { default: "viewer" } });
    openPortal("security", api);
    expect(await screen.findByText("The mode “under attack” is on in default")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Under attack…" })).toBeNull();
  });

  it("is not offered in a workspace that may not use the plugin", async () => {
    const api = withPlugins();
    api.allowedPlugins.default = ["waf"];
    openPortal("security", api);
    expect(await screen.findByText("No route looks for attacks")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Under attack…" })).toBeNull();
  });
});
