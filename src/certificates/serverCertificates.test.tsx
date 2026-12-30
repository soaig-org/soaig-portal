import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { serverCertificate } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";
import { directoryOf } from "./serverSamples";

const TAB = "workspaces/staging?tab=certificates";
const AUTHORITY = { certificate: "Servers\n", not_after: "2036-12-24T00:00:00Z" };
const RENEWAL = { service: "orders", key_id: "k", created_by: "ada", created_at: "2026-12-24T00:00:00Z" };

const withAuthority = () => {
  const api = new FakeAdminApi();
  api.serverCertificates.authority = AUTHORITY;
  return api;
};
const inDialog = () => within(screen.getByRole("dialog"));

afterEach(() => vi.unstubAllGlobals());

it("creates the authority, then a certificate for the server of a service", async () => {
  const { api, user } = openPortal(TAB);
  await user.click(await screen.findByRole("button", { name: "Create the authority of the servers" }));
  await user.click(await screen.findByRole("button", { name: "Create a certificate for a server" }));
  expect(inDialog().getByText("The certificate is for its host: orders.internal")).toBeTruthy();
  await user.click(inDialog().getByRole("button", { name: "Create" }));
  expect(await screen.findByRole("button", { name: "Download orders.pem" })).toBeTruthy();
  expect(JSON.parse(api.bodies.at(-1) ?? "")).toEqual({ service: "orders", days: 365 });
  expect(screen.getByText(/ssl_certificate_key \/etc\/soaig\/orders\.pem/)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Caddy" }));
  expect(screen.getByText(/tls \/etc\/soaig\/orders\.pem \/etc\/soaig\/orders\.pem/)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "I have saved it" }));
  expect(screen.getByRole("row", { name: /^orders orders\.internal 1 ada/ })).toBeTruthy();
});

it("signs the request of a server that keeps its key", async () => {
  const { api, user } = openPortal(TAB, withAuthority());
  await user.click(await screen.findByRole("button", { name: "Create a certificate for a server" }));
  await user.click(inDialog().getByRole("radio", { name: "Created on the server" }));
  await user.type(inDialog().getByLabelText("Certificate request"), "a request");
  await user.click(inDialog().getByRole("button", { name: "Create" }));
  expect(await screen.findByText(/ssl_certificate_key \/etc\/soaig\/orders\.key/)).toBeTruthy();
  expect(JSON.parse(api.bodies.at(-1) ?? "")).toEqual({ service: "orders", days: 365, request: "a request" });
});

it("lets a server renew its certificates, then stops it", async () => {
  vi.stubGlobal("isSecureContext", false);
  const api = withAuthority();
  const { user } = openPortal(TAB, api);
  await user.click(await screen.findByRole("button", { name: "Renew automatically" }));
  expect(inDialog().getByText("This page is not in HTTPS.")).toBeTruthy();
  api.fail("POST /v1/workspaces/staging/server-renewals", 500, "Not now.");
  await user.click(inDialog().getByRole("button", { name: "Create the access" }));
  expect(await screen.findByText("Not now.")).toBeTruthy();
  await user.click(inDialog().getByRole("button", { name: "Create the access" }));

  expect(await screen.findByText("https://CONTROL_PLANE/acme/staging/orders/directory")).toBeTruthy();
  expect(inDialog().getByText(/^Write the HTTPS address of the control plane/)).toBeTruthy();
  expect(inDialog().getByText("the-secret")).toBeTruthy();
  expect(inDialog().getByText(/external_account_key the-key \/etc\/soaig\/orders\.secret;/)).toBeTruthy();
  await user.click(inDialog().getByRole("button", { name: "Caddy" }));
  expect(inDialog().getByText(/eab the-key the-secret/)).toBeTruthy();
  await user.click(inDialog().getByRole("button", { name: "Certbot" }));
  expect(inDialog().getByText(/--domain orders\.internal/)).toBeTruthy();
  await user.click(inDialog().getByRole("button", { name: "I have copied it" }));

  expect(screen.getByRole("row", { name: /^orders ada Never/ })).toBeTruthy();
  // No other service needs one.
  expect(screen.queryByRole("button", { name: "Renew automatically" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Stop the renewal of orders" }));
  await user.click(inDialog().getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Stop the renewal of orders" }));
  await user.click(inDialog().getByRole("button", { name: "Stop" }));
  await waitFor(() => expect(screen.queryByRole("row", { name: /Never/ })).toBeNull());
});

it("gives the address of the page to the servers when it is in HTTPS", () => {
  vi.stubGlobal("location", { protocol: "https:", host: "soaig.test:8443" });
  const renewal = { ...RENEWAL, secret: "s", directory: "/acme/staging/orders/directory" };
  expect(directoryOf(renewal)).toBe("https://soaig.test:8443/acme/staging/orders/directory");
});

it("says which services do not use their certificate yet", async () => {
  const api = withAuthority();
  api.serverCertificates.renewals = [{ ...RENEWAL, last_used_at: "2026-12-25T00:00:00Z" }];
  const { user } = openPortal(TAB, api);
  await screen.findByText("These services do not accept the certificates of this authority yet.");
  await user.click(screen.getByRole("link", { name: "orders" }));
  await user.selectOptions(await screen.findByLabelText("Protocol"), "https");
  await user.click(screen.getByRole("checkbox", { name: "Workspace authority" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() =>
    expect(JSON.parse(api.bodies.at(-1) ?? "")).toMatchObject({ workspace_authority: true }),
  );
});

it("revokes a certificate, and forgets an expired one", async () => {
  const api = withAuthority();
  api.serverCertificates.items = [
    serverCertificate("old", { serial: "2", not_after: "2026-01-01T00:00:00Z" }),
    serverCertificate("orders"),
  ];
  api.signInAs({ name: "eve", administrator: false, roles: { staging: "editor" } });
  const { user } = openPortal(TAB, api);
  await user.click(await screen.findByRole("button", { name: "Delete old 2" }));
  expect(inDialog().getByText(/has expired/)).toBeTruthy();
  await user.click(inDialog().getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Revoke orders 1" }));
  await user.click(inDialog().getByRole("button", { name: "Revoke" }));
  expect(await screen.findByText(/^Revoked on/)).toBeTruthy();
  expect(api.requests).toContain("DELETE /v1/workspaces/staging/server-certificates/1");
  // The rest belongs to an administrator.
  expect(screen.queryByRole("button", { name: /authority/ })).toBeNull();
});

it("replaces the authority in two steps, then deletes it", async () => {
  const api = withAuthority();
  api.serverCertificates.items = [serverCertificate("orders", { former: true })];
  const { user } = openPortal(TAB, api);
  expect(await screen.findByText("Former authority")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Replace the authority of the servers" }));
  await user.click(inDialog().getByRole("button", { name: "Replace" }));
  await user.click(await screen.findByRole("button", { name: "Refuse the former authority" }));
  api.fail("DELETE /v1/workspaces/staging/server-authority/former", 422, "Invalid.", [
    {
      entity: "service/lent",
      path: "authorities",
      message:
        'in the workspace "outlet", holds an authority of Soaig that was replaced or deleted: read the current one again',
    },
  ]);
  await user.click(inDialog().getByRole("button", { name: "Refuse" }));
  expect(await inDialog().findByText(/In the workspace outlet, holds an authority/)).toBeTruthy();
  await user.click(inDialog().getByRole("button", { name: "Refuse" }));
  await screen.findByRole("button", { name: "Replace the authority of the servers" });
  expect(api.requests).toContain("DELETE /v1/workspaces/staging/server-authority/former");
  await user.click(screen.getByRole("button", { name: "Delete the authority of the servers" }));
  await user.click(inDialog().getByRole("button", { name: "Delete" }));
  expect(await screen.findByRole("button", { name: "Create the authority of the servers" })).toBeTruthy();
});

it("asks for a service first", async () => {
  const api = withAuthority();
  api.serverCertificates.used = true;
  api.objects.services = [];
  openPortal(TAB, api);
  expect(await screen.findByRole("link", { name: "Create a service first" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Create a certificate for a server" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete the authority of the servers" })).toBeNull();
});

it("only shows them to a reader", async () => {
  const api = new FakeAdminApi();
  api.signInAs({ name: "vic", administrator: false, roles: { staging: "viewer" } });
  openPortal(TAB, api);
  await screen.findByRole("heading", { name: "Certificates of the servers" });
  expect(screen.queryByRole("button", { name: /server/ })).toBeNull();
});

it("says that the certificates cannot be read", async () => {
  const api = new FakeAdminApi();
  api.fail("GET /v1/workspaces/staging/server-certificates", 500, "Not now.");
  openPortal(TAB, api);
  expect(await screen.findByText("Not now.")).toBeTruthy();
});
