import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { gateway } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

const VIEWER = { name: "alice", administrator: false, roles: { "*": "editor" } } as const;
const DATES = { created_at: "2026-12-21T12:00:00Z", expires_at: "2027-03-21T12:00:00Z" };

describe("a new gateway", () => {
  it("gives the command that starts it", async () => {
    const { api, user } = openPortal();
    await user.click(await screen.findByRole("link", { name: "Add a gateway" }));
    await user.type(await screen.findByLabelText("Name of the gateway"), "edge");
    await user.click(screen.getByRole("button", { name: "Create a token" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Start this gateway" }));
    expect(api.bodies).toEqual(['{"name":"edge"}']);
    const command = dialog.getByText(/^docker run/).textContent;
    expect(command).toContain("SOAIG_CONTROL_PLANE=localhost:8005");
    expect(command).toContain("SOAIG_JOIN_TOKEN=soaig_join_secret");
    expect(command).toMatch(/ghcr\.io\/soaig-org\/soaig-gateway:0\.4\.0$/);
    expect(dialog.getByText("Waiting for edge…")).toBeTruthy();
    await user.click(dialog.getByRole("button", { name: "I have copied it" }));
    expect(await screen.findByRole("row", { name: /^edge One gateway/ })).toBeTruthy();
  });

  it("says when it is connected", async () => {
    const api = new FakeAdminApi();
    api.gateways = [gateway({ name: "edge" })];
    const { user } = openPortal("gateways/+new", api);
    await user.type(await screen.findByLabelText("Name of the gateway"), "edge");
    await user.click(screen.getByRole("button", { name: "Create a token" }));
    expect(await screen.findByRole("link", { name: "edge is connected." })).toBeTruthy();
  });

  it("gives a token to a whole cluster, with an end", async () => {
    const { api, user } = openPortal("gateways/+new");
    await user.click(await screen.findByRole("radio", { name: "The gateways of a cluster" }));
    await user.selectOptions(screen.getByLabelText("Cluster"), "unknown");
    await user.type(screen.getByLabelText("Name of the token"), "winter");
    await user.click(screen.getByRole("button", { name: "Create a token" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Start the gateways of unknown" }));
    expect(dialog.queryByText(/Waiting/)).toBeNull();
    const { expires_at, ...document } = JSON.parse(api.bodies[0] ?? "");
    expect(document).toEqual({ name: "winter", cluster: "unknown" });
    expect(new Date(expires_at).getTime()).toBeGreaterThan(Date.now());
  });

  it("goes back to a single gateway", async () => {
    const { user } = openPortal("gateways/+new");
    await user.click(await screen.findByRole("radio", { name: "The gateways of a cluster" }));
    await user.click(screen.getByRole("radio", { name: "One gateway" }));
    expect(screen.getByLabelText("Name of the gateway")).toBeTruthy();
    expect(screen.queryByLabelText("Cluster")).toBeNull();
  });

  it("explains how to add several ones without a cluster", async () => {
    const api = new FakeAdminApi();
    api.clusters = [];
    openPortal("gateways/+new", api);
    expect(await screen.findByRole("link", { name: "New cluster" })).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("says why the control plane refuses", async () => {
    const api = new FakeAdminApi();
    const reason =
      "The control plane cannot sign the certificate of a gateway: the control plane has no ca.key.";
    api.fail("POST /v1/join-tokens", 409, reason);
    const { user } = openPortal("gateways/+new", api);
    await user.type(await screen.findByLabelText("Name of the gateway"), "edge");
    await user.click(screen.getByRole("button", { name: "Create a token" }));
    expect(await screen.findByText(/use soaigctl certs\.$/)).toBeTruthy();
  });

  it("says that the tokens cannot be read", async () => {
    const api = new FakeAdminApi();
    api.fail("GET /v1/join-tokens", 500, "Broken.");
    openPortal("gateways/+new", api);
    expect(await screen.findByText("Broken.")).toBeTruthy();
  });

  it("is only for the administrators", async () => {
    const api = new FakeAdminApi();
    api.signInAs(VIEWER);
    openPortal("gateways/+new", api);
    expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Create a token" })).toBeNull();
    expect(api.requests).not.toContain("GET /v1/join-tokens");
  });
});

it("revokes a token", async () => {
  const api = new FakeAdminApi();
  api.joinTokens = [{ name: "winter", cluster: "payments", ...DATES, last_used_at: DATES.created_at }];
  const { user } = openPortal("gateways/+new", api);
  await user.click(await screen.findByRole("button", { name: "Revoke winter" }));
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Revoke winter" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Revoke" }));
  await waitFor(() => expect(screen.queryByText("winter")).toBeNull());
  expect(api.joinTokens).toEqual([]);
});

describe("removing a gateway", () => {
  const open = (state: "offline" | "healthy", api = new FakeAdminApi()) => {
    api.gateways = [gateway({ name: "edge", state }), gateway({ name: "other" })];
    return openPortal("gateways/edge", api);
  };

  it("refuses its certificate", async () => {
    const { api, user } = open("offline");
    await user.click(await screen.findByRole("button", { name: "Remove" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remove" }));
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
    expect(api.requests).toContain("DELETE /v1/data-planes/edge");
    await waitFor(() => expect(screen.queryByRole("link", { name: "edge" })).toBeNull());
  });

  it("is not offered while it works, nor to the others", async () => {
    open("healthy");
    expect(await screen.findByRole("heading", { name: "edge" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
  });

  it("is only for the administrators", async () => {
    const api = new FakeAdminApi();
    api.signInAs(VIEWER);
    open("offline", api);
    expect(await screen.findByText(/^Offline/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
  });
});
