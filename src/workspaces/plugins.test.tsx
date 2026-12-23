import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

const limited = (plugins: string[]) => {
  const api = new FakeAdminApi();
  api.allowedPlugins = { default: plugins };
  return api;
};

describe("plugins of a workspace", () => {
  it("allows some plugins, then all of them again", async () => {
    const { api, user } = openPortal("workspaces");
    await user.click(await screen.findByRole("button", { name: "Plugins of staging" }));
    await user.click(await screen.findByLabelText("Chosen plugins"));
    // The workspace would no longer work without the ones that it uses.
    const used = screen.getByRole<HTMLInputElement>("checkbox", { name: /rate-limiting/ });
    expect([used.checked, used.disabled]).toEqual([true, true]);
    await user.click(screen.getByLabelText("waf"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("cell", { name: "2" })).toBeTruthy();
    expect(api.allowedPlugins.staging).toEqual(["rate-limiting", "waf"]);
    expect(api.hosts).toEqual({});

    await user.click(screen.getByRole("button", { name: "Plugins of staging" }));
    await user.click(await screen.findByLabelText("waf"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.allowedPlugins.staging).toEqual(["rate-limiting"]));

    await user.click(await screen.findByRole("button", { name: "Plugins of staging" }));
    await user.click(await screen.findByLabelText("All the plugins"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.allowedPlugins.staging).toBeNull());
  });

  it("explains a refusal, and closes without saving", async () => {
    const { api, user } = openPortal("workspaces");
    api.fail("PUT /v1/workspaces/staging", 422, "The configuration is not valid.");
    await user.click(await screen.findByRole("button", { name: "Plugins of staging" }));
    await user.click(await screen.findByRole("button", { name: "Save" }));
    expect(await screen.findByText("The configuration is not valid.")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("tells that no plugin is allowed", async () => {
    openPortal("workspaces", limited([]));
    const row = within(await screen.findByRole("row", { name: /^default/ }));
    expect(row.getByRole("cell", { name: "None" })).toBeTruthy();
  });

  it("only offers the plugins of the workspace", async () => {
    openPortal("w/default/plugins/+new", limited(["waf"]));
    expect(await screen.findByText("An administrator chose the plugins of this workspace.")).toBeTruthy();
    expect(screen.getByRole("button", { name: /waf/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /rate-limiting/ })).toBeNull();
  });

  it("says why it offers no plugin", async () => {
    openPortal("w/default/plugins/+new", limited([]));
    expect(await screen.findByText("An administrator allows no plugin in this workspace.")).toBeTruthy();
  });

  it.each([
    ["quotas", "No quota on the models", "Set a quota"],
    ["security", "No route looks for attacks", "Turn on the plugin waf"],
    ["w/default/services/orders", "Delete", "Expose as MCP"],
  ])("leads to no plugin that is out of reach, from %s", async (path, loaded, link) => {
    openPortal(path);
    expect(await screen.findByRole("link", { name: link })).toBeTruthy();
    cleanup();
    openPortal(path, limited([]));
    await screen.findAllByText(loaded);
    await waitFor(() => expect(screen.queryByRole("link", { name: link })).toBeNull());
  });
});
