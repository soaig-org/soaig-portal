import { screen, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { clientCertificate } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

const TAB = "workspaces/staging?tab=certificates";
const AUTHORITY = "Soaig authority\n";

const withAuthority = () => {
  const api = new FakeAdminApi();
  api.hosts = { staging: ["*.example.com"] };
  api.clientCertificates.authority = {
    certificate: AUTHORITY,
    not_after: "2036-12-24T00:00:00Z",
    used: false,
  };
  return api;
};
const inDialog = () => within(screen.getByRole("dialog"));

it("creates the authority, a certificate, then asks the clients for it", async () => {
  const api = withAuthority();
  api.clientCertificates.authority = null;
  const { user } = openPortal(TAB, api);
  api.fail("POST /v1/workspaces/staging/client-authority", 500, "Not now.");
  await user.click(await screen.findByRole("button", { name: "Create the authority" }));
  expect(await screen.findByText("Not now.")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Create the authority" }));

  const saved: Blob[] = [];
  vi.stubGlobal(
    "URL",
    Object.assign(URL, { createObjectURL: (b: Blob) => `blob:${saved.push(b)}`, revokeObjectURL: vi.fn() }),
  );
  await user.click(await screen.findByRole("button", { name: "Create a certificate for a client" }));
  await user.type(inDialog().getByLabelText("Name"), "partner");
  await user.click(inDialog().getByRole("button", { name: "Create" }));
  await user.click(await screen.findByRole("button", { name: "Download partner.pem" }));
  expect(await saved[0]?.text()).toBe("the certificate\nthe private key\n");
  expect(screen.getByText("curl --cert partner.pem https://www.example.com/")).toBeTruthy();
  expect(JSON.parse(api.bodies.at(-1) ?? "")).toEqual({ name: "partner", days: 90 });
  await user.click(screen.getByRole("button", { name: "I have saved it" }));
  expect(screen.getByRole("row", { name: /^partner 1 ada/ })).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Ask for a certificate" }));
  await waitFor(() => expect(api.clientAuthorities).toEqual({ staging: AUTHORITY }));
  await waitFor(() => expect(screen.queryByText(/do not ask for these certificates yet/)).toBeNull());
  // The form above tells the same.
  expect(screen.getByLabelText("Authorities of the clients")).toHaveProperty("value", AUTHORITY);
  expect(screen.queryByRole("button", { name: "Delete the authority" })).toBeNull();
});

it("signs the request of a client that keeps its key", async () => {
  vi.stubGlobal("isSecureContext", false);
  const { api, user } = openPortal(TAB, withAuthority());
  await user.click(await screen.findByRole("button", { name: "Create a certificate for a client" }));
  expect(inDialog().getByText("This page is not in HTTPS.")).toBeTruthy();
  await user.type(inDialog().getByLabelText("Name"), "bank");
  await user.clear(inDialog().getByLabelText("Valid for, in days"));
  await user.type(inDialog().getByLabelText("Valid for, in days"), "30");
  await user.click(inDialog().getByRole("radio", { name: "Created by the client" }));
  expect(inDialog().queryByText("This page is not in HTTPS.")).toBeNull();
  await user.type(inDialog().getByLabelText("Certificate request"), "a request");
  api.fail("POST /v1/workspaces/staging/client-certificates", 422, "The configuration is not valid.", [
    { path: "request", message: "must be a certificate request (CSR) in PEM, signed by its own key" },
  ]);
  await user.click(inDialog().getByRole("button", { name: "Create" }));
  expect(await screen.findByText(/must be a certificate request/)).toBeTruthy();
  await user.click(inDialog().getByRole("button", { name: "Create" }));
  expect(
    await screen.findByText("curl --cert bank.pem --key bank.key https://www.example.com/"),
  ).toBeTruthy();
  expect(JSON.parse(api.bodies.at(-1) ?? "")).toEqual({ name: "bank", days: 30, request: "a request" });
  vi.unstubAllGlobals();
});

it("revokes a certificate, and forgets an expired one", async () => {
  const api = withAuthority();
  api.clientAuthorities = { staging: "our authority\n" };
  api.clientCertificates.items = [
    clientCertificate("old", { serial: "2", not_after: "2026-01-01T00:00:00Z" }),
    clientCertificate("partner"),
  ];
  api.signInAs({ name: "eve", administrator: false, roles: { staging: "editor" } });
  const { user } = openPortal(TAB, api);
  await user.click(await screen.findByRole("button", { name: "Delete old 2" }));
  expect(inDialog().getByText(/has expired/)).toBeTruthy();
  await user.click(inDialog().getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Revoke partner 1" }));
  await user.click(inDialog().getByRole("button", { name: "Revoke" }));
  expect(await screen.findByText(/^Revoked on/)).toBeTruthy();
  expect(api.requests).toContain("DELETE /v1/workspaces/staging/client-certificates/1");
  expect(screen.queryByRole("button", { name: /^Revoke/ })).toBeNull();
  // The rest belongs to an administrator.
  expect(screen.queryByRole("button", { name: /authority|Accept/ })).toBeNull();
});

it("adds the authority to the ones of the workspace, then replaces it", async () => {
  const api = withAuthority();
  api.clientAuthorities = { staging: "our authority\n" };
  const { user } = openPortal(TAB, api);
  await user.click(await screen.findByRole("button", { name: "Accept these certificates" }));
  await waitFor(() => expect(api.clientAuthorities).toEqual({ staging: `our authority\n${AUTHORITY}` }));
  await user.click(screen.getByRole("button", { name: "Replace the authority" }));
  await user.click(inDialog().getByRole("button", { name: "Replace" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(JSON.parse(api.bodies.at(-1) ?? "")).toEqual({ replace: true });
});

it("deletes the authority", async () => {
  const { user } = openPortal(TAB, withAuthority());
  await user.click(await screen.findByRole("button", { name: "Delete the authority" }));
  await user.click(inDialog().getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Delete the authority" }));
  await user.click(inDialog().getByRole("button", { name: "Delete" }));
  expect(await screen.findByRole("button", { name: "Create the authority" })).toBeTruthy();
});

it("only shows them to a reader", async () => {
  const api = withAuthority();
  api.clientCertificates.items = [clientCertificate("partner")];
  api.signInAs({ name: "vic", administrator: false, roles: { staging: "viewer" } });
  openPortal(TAB, api);
  await screen.findByRole("row", { name: /^partner/ });
  expect(screen.queryByRole("button", { name: /Revoke|Create|authority|Ask/ })).toBeNull();
});
