import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../app/App";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

function openDoor(fragment = "", api = new FakeAdminApi()) {
  api.signUp = {
    ...api.signUp,
    enabled: true,
    email_domains: ["example.com", "example.org"],
    host_domain: "apis.example.com",
  };
  history.replaceState(null, "", `/portal/${fragment}`);
  render(<App />);
  return { api, user: userEvent.setup() };
}

describe("a person without account", () => {
  it("receives a link", async () => {
    const { api, user } = openDoor();
    await user.click(await screen.findByRole("button", { name: "Create an account" }));
    expect(document.title).toBe("Create an account · Soaig");
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Create an account" }));
    expect(screen.getByText("In one of these domains: example.com, example.org.")).toBeTruthy();
    await user.type(screen.getByLabelText("Work email"), "ann@example.com");
    await user.click(screen.getByRole("button", { name: "Receive a link" }));
    const answer = await screen.findByText(/We write to ann@example.com/);
    expect(document.activeElement?.contains(answer)).toBe(true);
    expect(document.activeElement).not.toBe(document.body);
    expect(api.bodies).toEqual(['{"email":"ann@example.com"}']);
    await user.click(screen.getByRole("button", { name: "I already have an account" }));
    expect(screen.getByLabelText("Password")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Sign in" }));
  });

  it("learns why an address is refused", async () => {
    const { api, user } = openDoor();
    api.fail("POST /v1/sign-up/requests", 422, "The configuration is not valid.", [
      { path: "email", message: "must be in one of these domains: example.com, example.org" },
    ]);
    await user.click(await screen.findByRole("button", { name: "Create an account" }));
    await user.type(screen.getByLabelText("Work email"), "ann@example.net{Enter}");
    expect(await screen.findByText("Choose an address in example.com, example.org.")).toBeTruthy();
  });

  it("creates the account with the link, and enters", async () => {
    const { api, user } = openDoor("#sign-up=soaig_code");
    const name = await screen.findByLabelText("Your name, and the one of your workspace");
    expect(location.hash).toBe("");
    await user.type(name, "ann");
    expect(await screen.findByText(/answer on ann\.apis\.example\.com/)).toBeTruthy();
    await user.type(screen.getByLabelText("First name"), "Ann");
    await user.type(screen.getByLabelText("Last name"), "Martin");
    await user.type(screen.getByLabelText("Password"), "a long password");
    const again = screen.getByLabelText("The same password again");
    await user.type(again, "a long passwort{Enter}");
    expect(await screen.findByText("The two passwords are different.")).toBeTruthy();
    expect(api.bodies).toEqual([]);
    await user.type(again, "{Backspace}d");
    await user.click(screen.getByRole("button", { name: "Create my account" }));
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
    expect(JSON.parse(api.bodies[0] ?? "")).toEqual({
      code: "soaig_code",
      name: "ann",
      password: "a long password",
      first_name: "Ann",
      last_name: "Martin",
    });
  });

  it("creates a workspace after the identity provider, without password", async () => {
    sessionStorage.setItem("soaig.sign-in", '{"verifier":"v","address":"/portal/"}');
    const { api, user } = openDoor("#new-workspace=soaig_code");
    await user.type(await screen.findByLabelText("Name of your workspace"), "ann");
    expect(location.hash).toBe("");
    expect(screen.queryByLabelText("The same password again")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Create my workspace" }));
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
    expect(JSON.parse(api.bodies[0] ?? "")).toEqual({ code: "soaig_code", verifier: "v", name: "ann" });
  });

  it("may give up after the identity provider", async () => {
    sessionStorage.setItem("soaig.sign-in", '{"verifier":"v","address":"/portal/"}');
    const { user } = openDoor("#new-workspace=soaig_code");
    await screen.findByLabelText("Name of your workspace");
    await user.click(screen.getByRole("button", { name: "I already have an account" }));
    expect(screen.getByLabelText("Password")).toBeTruthy();
  });

  it.each([true, false])("chooses how to prove who they are, with emails: %s", async (sendsEmails) => {
    const api = new FakeAdminApi();
    Object.assign(api, { provider: "Company", sendsEmails });
    const { user } = openDoor("", api);
    await user.click(await screen.findByRole("button", { name: "Create an account" }));
    expect(screen.getByRole("button", { name: "Sign up with Company" })).toBeTruthy();
    expect(screen.queryByLabelText("Work email") !== null).toBe(sendsEmails);
  });

  it("is not invited when only administrators create accounts", async () => {
    const api = new FakeAdminApi();
    render(<App />);
    await screen.findByLabelText("Password");
    await waitFor(() => expect(api.requests).toContain("GET /v1/session/methods"));
    expect(screen.queryByRole("button", { name: "Create an account" })).toBeNull();
  });
});

describe("an administrator", () => {
  it("opens the sign-up", async () => {
    const { api, user } = openPortal("users");
    await user.click(await screen.findByRole("link", { name: "Let people create their own account." }));
    await user.click(await screen.findByLabelText("Everyone in the domains below"));
    await user.type(screen.getByLabelText("Email domains"), "example.com");
    await user.type(screen.getByLabelText("Domain of the workspaces"), "apis.acme.com");
    expect(screen.getByText(/only serves shop\.apis\.acme\.com/)).toBeTruthy();
    await user.selectOptions(screen.getByLabelText("Cluster that serves them"), "payments");
    await user.click(screen.getByLabelText("Chosen plugins"));
    await user.click(screen.getByLabelText("rate-limiting"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("The sign-up is saved.")).toBeTruthy();
    expect(api.signUp).toEqual({
      available: true,
      enabled: true,
      email_domains: ["example.com"],
      host_domain: "apis.acme.com",
      plugins: ["rate-limiting"],
      cluster: "payments",
    });
  });

  it("closes it, without a cluster to choose", async () => {
    const api = new FakeAdminApi();
    api.clusters = [];
    api.signUp = { ...api.signUp, enabled: true, available: false, cluster: null };
    const { user } = openPortal("sign-up", api);
    expect(await screen.findByText("Nobody can sign up for now.")).toBeTruthy();
    expect(screen.queryByLabelText("Cluster that serves them")).toBeNull();
    await user.click(screen.getByLabelText("Administrators only"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.signUp.enabled).toBe(false));
  });

  it("goes back to the gateways without cluster", async () => {
    const api = new FakeAdminApi();
    api.signUp = { ...api.signUp, cluster: "payments" };
    const { user } = openPortal("sign-up", api);
    await user.selectOptions(await screen.findByLabelText("Cluster that serves them"), "");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.signUp.cluster).toBeNull());
  });

  it("learns why the settings cannot be read", async () => {
    const api = new FakeAdminApi();
    api.fail("GET /v1/sign-up", 500, "The control plane hit an unexpected error.");
    openPortal("sign-up", api);
    expect(await screen.findByText("The control plane hit an unexpected error.")).toBeTruthy();
  });

  it("finds the settings from the audit log", async () => {
    const api = new FakeAdminApi();
    api.auditLog = [
      {
        id: 1,
        at: "2026-12-21T12:00:00Z",
        author: "bob",
        action: "update",
        kind: "sign_up",
        name: "sign-up",
      },
    ];
    openPortal("audit", api);
    const link = await screen.findByRole("link", { name: "sign_up/sign-up" });
    expect(link.getAttribute("href")).toBe("/portal/sign-up");
  });
});

it("is closed to the others", async () => {
  const api = new FakeAdminApi();
  api.signInAs({ name: "alice", administrator: false, roles: { "*": "editor" } });
  openPortal("sign-up", api);
  expect(await screen.findByText("Only an administrator may do this.")).toBeTruthy();
});
