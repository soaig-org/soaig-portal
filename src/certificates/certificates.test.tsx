import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { certificate } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

const TAB = "workspaces/staging?tab=certificates";
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

const withDomains = () => {
  const api = new FakeAdminApi();
  api.hosts = { staging: ["shop.example.com"] };
  return api;
};
const row = async (name: string | RegExp) => within(await screen.findByRole("row", { name }));

it("adds a certificate from files, replaces it, then deletes it", async () => {
  const { api, user } = openPortal(TAB, withDomains());
  await user.click(await screen.findByRole("button", { name: "Add a certificate" }));
  await user.type(screen.getByLabelText("Name"), "main");
  await user.upload(screen.getByLabelText("Certificate file"), new File(["the chain"], "shop.crt"));
  await user.type(screen.getByLabelText("Private key"), "the key");
  await waitFor(() => expect(screen.getByLabelText("Certificate")).toHaveProperty("value", "the chain"));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
  expect(await screen.findByText(/^The certificate main is saved/)).toBeTruthy();
  expect(api.requests).toContain("PUT /v1/workspaces/staging/certificates/main");
  expect(JSON.parse(api.bodies.at(-1) ?? "")).toEqual({
    purpose: "server",
    certificate: "the chain",
    private_key: "the key",
  });
  expect((await row(/^main/)).getByText("Example CA")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Replace main" }));
  const dialog = within(screen.getByRole("dialog", { name: "Replace main" }));
  expect(dialog.queryByLabelText("Name")).toBeNull();
  await user.click(dialog.getByRole("button", { name: "Cancel" }));

  await user.click(screen.getByRole("button", { name: "Delete main" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("button", { name: "Delete main" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
  expect(await screen.findByText("None yet.")).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  expect(api.certificates.items).toEqual([]);
});

it("keeps a certificate for the services, without any domain", async () => {
  const { api, user } = openPortal(TAB, new FakeAdminApi());
  await user.click(await screen.findByRole("button", { name: "Add a certificate" }));
  expect(screen.queryByRole("radio", { name: "The domains of this workspace" })).toBeNull();
  await user.type(screen.getByLabelText("Name"), "partner");
  await user.type(screen.getByLabelText("Certificate"), "a");
  await user.type(screen.getByLabelText("Private key"), "b");
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
  expect((await row(/^partner/)).getByText("Services")).toBeTruthy();
  expect(JSON.parse(api.bodies.at(-1) ?? "").purpose).toBe("client");

  await user.click(screen.getByRole("button", { name: "Delete partner" }));
  expect(screen.getByText(/that a service still names cannot be deleted/)).toBeTruthy();
});

it("chooses what a new certificate is for, and keeps it when it is replaced", async () => {
  const { api, user } = openPortal(TAB, withDomains());
  const send = async () => {
    await user.type(screen.getByLabelText("Certificate"), "a");
    await user.type(screen.getByLabelText("Private key"), "b");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    await row(/^partner/);
    return JSON.parse(api.bodies.at(-1) ?? "").purpose;
  };
  await user.click(await screen.findByRole("button", { name: "Add a certificate" }));
  await user.type(screen.getByLabelText("Name"), "partner");
  await user.click(screen.getByRole("radio", { name: "The services that check their clients" }));
  expect(await send()).toBe("client");
  await user.click(screen.getByRole("button", { name: "Replace partner" }));
  expect(screen.queryByRole("radio", { name: "The domains of this workspace" })).toBeNull();
  expect(await send()).toBe("client");
});

it("asks the clients for a certificate, then stops", async () => {
  const { api, user } = openPortal(TAB, withDomains());
  await user.click(await screen.findByRole("radio", { name: "Only the clients that have a certificate" }));
  await user.type(screen.getByLabelText("Authorities of the clients"), "our authority");
  const save = async () => {
    const buttons = screen.getAllByRole("button", { name: "Save" });
    await user.click(buttons[buttons.length - 1] as HTMLElement);
    await screen.findByText("The certificates of staging are saved.");
  };
  await save();
  expect(api.clientAuthorities).toEqual({ staging: "our authority" });
  expect(api.clientRevocations).toEqual({ staging: null });
  await user.type(screen.getByLabelText("Revoked certificates"), "our list");
  await save();
  expect(api.clientRevocations).toEqual({ staging: "our list" });
  cleanup();

  const again = openPortal(TAB, api);
  const authorities = await screen.findByLabelText("Authorities of the clients");
  expect(authorities).toHaveProperty("value", "our authority");
  expect(screen.getByLabelText("Revoked certificates")).toHaveProperty("value", "our list");
  await again.user.click(screen.getByRole("radio", { name: "Every client" }));
  await again.user.click(screen.getAllByRole("button", { name: "Save" }).at(-1) as HTMLElement);
  await waitFor(() => expect(api.clientAuthorities).toEqual({ staging: null }));
  expect(api.clientRevocations).toEqual({ staging: null });
});

it("explains a refusal, and keeps what was typed", async () => {
  const { api, user } = openPortal(TAB, withDomains());
  api.fail("PUT /v1/workspaces/staging/certificates/main", 422, "The configuration is not valid.", [
    { path: "private_key", message: "is not the one of this certificate" },
  ]);
  await user.click(await screen.findByRole("button", { name: "Add a certificate" }));
  await user.type(screen.getByLabelText("Name"), "main");
  await user.type(screen.getByLabelText("Certificate"), "a");
  await user.type(screen.getByLabelText("Private key"), "b");
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
  expect(await screen.findByText(/is not the one of this certificate/)).toBeTruthy();
  expect(screen.getByLabelText("Certificate")).toHaveProperty("value", "a");
});

it("warns before a private key crosses the network in clear", async () => {
  vi.stubGlobal("isSecureContext", false);
  const { user } = openPortal(TAB, withDomains());
  await user.click(await screen.findByRole("button", { name: "Add a certificate" }));
  expect(screen.getByText("This page is not in HTTPS.")).toBeTruthy();
  vi.unstubAllGlobals();
});

it("tells which certificates need attention", async () => {
  const api = withDomains();
  api.certificates.items = [
    certificate("fine"),
    certificate("soon", { not_after: inDays(3) }),
    certificate("old", { not_after: inDays(-1), hosts: [] }),
    certificate("lost", { readable: false }),
  ];
  openPortal(TAB, api);
  expect((await row(/^soon/)).getByText("Expires soon")).toBeTruthy();
  expect((await row(/^old/)).getByText("Expired")).toBeTruthy();
  expect((await row(/^lost/)).getByText("Private key lost, replace it")).toBeTruthy();
  expect((await row(/^fine/)).queryByText(/Expire/)).toBeNull();
});

it("turns the automatic certificates on, and tells what happens", async () => {
  const api = withDomains();
  const { user } = openPortal(TAB, api);
  await user.click(await screen.findByRole("checkbox", { name: "Obtain and renew them automatically" }));
  expect(screen.getByText(/the terms of Let’s Encrypt/)).toBeTruthy();
  const next_at = inDays(0);
  const obtained = certificate("", { not_after: inDays(3) });
  api.certificates.automatic = [
    { host: "new.example.com", next_at },
    { host: "good.example.com", certificate: obtained, next_at },
    { host: "wrong.example.com", problem: "The DNS does not know wrong.example.com.", next_at },
    { host: "late.example.com", certificate: obtained, problem: "The authority refused: later", next_at },
  ];
  await user.click(screen.getAllByRole("button", { name: "Save" })[0] as HTMLElement);
  expect(await screen.findByText("The certificates of staging are saved.")).toBeTruthy();
  expect(api.automatic).toEqual({ staging: true });
  expect((await row(/^new/)).getByText("Requested")).toBeTruthy();
  // A short life is usual for these.
  expect((await row(/^good.*Obtained/)).queryByText("Expires soon")).toBeNull();
  expect(
    (await row(/^wrong/)).getByText(/The DNS does not know wrong.example.com. Next attempt/),
  ).toBeTruthy();
  expect((await row(/^late/)).getByText("Not obtained").className).toContain("warning");

  api.certificates.automatic = [];
  await user.click(screen.getByRole("button", { name: "Refresh" }));
  await waitFor(() => expect(screen.queryByRole("row", { name: /^new/ })).toBeNull());
});

it("names another authority by its host", async () => {
  const api = withDomains();
  api.certificates.authority = "https://pki.example.com/acme";
  openPortal(TAB, api);
  expect(await screen.findByText(/the terms of pki.example.com/)).toBeTruthy();
});

it("says what is missing", async () => {
  const api = new FakeAdminApi();
  api.certificates.available = false;
  openPortal(TAB, api);
  expect(await screen.findByText(/no key to protect the private ones/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "Give some to this workspace" }).getAttribute("href")).toBe(
    "/portal/workspaces/staging?tab=domains",
  );
  expect(screen.queryByRole("button", { name: "Add a certificate" })).toBeNull();
  expect(screen.getByRole<HTMLInputElement>("checkbox").disabled).toBe(true);
  cleanup();

  api.fail("GET /v1/workspaces/staging/certificates", 500, "Not now.");
  openPortal(TAB, api);
  expect(await screen.findByText("Not now.")).toBeTruthy();
});

it("only shows them to who may not change them", async () => {
  const api = withDomains();
  api.certificates.items = [certificate("main")];
  api.signInAs({ name: "carol", administrator: false, roles: { staging: "editor" } });
  openPortal(TAB, api);
  await row(/^main/);
  expect(screen.queryByRole("button", { name: /certificate|main|Save/ })).toBeNull();
});
