import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Challenge, Factor, Me } from "../api/types";
import { App } from "../app/App";
import { CODE, FakeAdminApi, KEY, PASSWORD, RECOVERY_CODES } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

const SETUP = { secret: "JBSWY3DPEHPK3PXP", uri: "otpauth://totp/Soaig:alice?secret=JBSWY3DPEHPK3PXP" };

async function givePassword(challenge: Omit<Challenge, "challenge">) {
  const api = new FakeAdminApi();
  api.challenge = challenge;
  render(<App />);
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Username or email"), "alice");
  await user.type(screen.getByLabelText("Password"), `${PASSWORD}{Enter}`);
  return { api, user };
}

describe("the sign in", () => {
  it("asks for the code of the application", async () => {
    const { api, user } = await givePassword({ method: "app" });
    expect(await screen.findByText("Open your authenticator application.")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Six-digit code"));
    expect(document.title).toBe("Confirm that it is you · Soaig");
    expect(screen.queryByRole("img", { name: "QR code" })).toBeNull();
    await user.type(screen.getByLabelText("Six-digit code"), "000000{Enter}");
    expect(await screen.findByText("is wrong, or was already used")).toBeTruthy();
    expect(sessionStorage.getItem("soaig.session")).toBeNull();
    await user.clear(screen.getByLabelText("Six-digit code"));
    await user.type(screen.getByLabelText("Six-digit code"), `${CODE}{Enter}`);
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
    expect(JSON.parse(api.bodies.at(-1) ?? "")).toEqual({ challenge: "soaig_challenge", code: CODE });
  });

  it("accepts a recovery code", async () => {
    const { user } = await givePassword({ method: "app" });
    await user.click(await screen.findByRole("button", { name: "Use a recovery code" }));
    await user.click(screen.getByRole("button", { name: "Use the application" }));
    expect(screen.getByLabelText("Six-digit code")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Use a recovery code" }));
    await user.type(screen.getByLabelText("Recovery code"), `${RECOVERY_CODES[0]}{Enter}`);
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
  });

  it("says where the email went, and may start again", async () => {
    const { user } = await givePassword({ method: "email", sent_to: "a•••@example.com" });
    expect(await screen.findByText(/sent a code to a•••@example\.com/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Use a recovery code" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Start again" }));
    expect(screen.getByLabelText("Password")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Username or email"));
  });

  it("adds the application, and shows the recovery codes before it enters", async () => {
    const { api, user } = await givePassword({ method: "app", setup: SETUP });
    expect(await screen.findByRole("img", { name: "QR code" })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: /Add an authenticator/ }));
    expect(screen.getByText("JBSW Y3DP EHPK 3PXP")).toBeTruthy();
    await user.type(screen.getByLabelText("Six-digit code"), `${CODE}{Enter}`);
    expect(await screen.findByRole("heading", { name: "Save your recovery codes" })).toBeTruthy();
    for (const code of RECOVERY_CODES) expect(screen.getByText(code)).toBeTruthy();
    expect(sessionStorage.getItem("soaig.session")).toBeNull();
    api.fail("PUT /v1/session", 503, "Not now.");
    await user.click(screen.getByRole("button", { name: "I have saved them" }));
    expect(await screen.findByText("Not now.")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "I have saved them" }));
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
    expect(sessionStorage.getItem("soaig.session")).toBe(KEY);
  });

  it("follows the creation of an account", async () => {
    const api = new FakeAdminApi();
    api.challenge = { method: "app", setup: SETUP };
    history.replaceState(null, "", "/portal/#sign-up=soaig_code");
    render(<App />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText("Your name, and the one of your workspace"), "ann");
    await user.type(screen.getByLabelText("First name"), "Ann");
    await user.type(screen.getByLabelText("Last name"), "Martin");
    await user.type(screen.getByLabelText("Password"), PASSWORD);
    await user.type(screen.getByLabelText("The same password again"), `${PASSWORD}{Enter}`);
    expect(await screen.findByRole("img", { name: "QR code" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Start again" }));
    expect(screen.getByRole("button", { name: "Sign in" })).toBeTruthy();
  });
});

function openAccount(authenticator?: Me["authenticator"]) {
  const api = new FakeAdminApi();
  api.signInAs({ name: "alice", administrator: false, roles: {}, authenticator });
  return openPortal("account", api);
}

describe("the account", () => {
  it("adds an application", async () => {
    const { user } = openAccount({ active: false, recovery_codes: 0 });
    await user.click(await screen.findByRole("button", { name: "Add an application" }));
    const dialog = () => within(screen.getByRole("dialog"));
    await user.type(dialog().getByLabelText("Current password"), `${PASSWORD}{Enter}`);
    expect(await dialog().findByRole("img", { name: "QR code" })).toBeTruthy();
    await user.type(dialog().getByLabelText("Six-digit code"), "000000{Enter}");
    expect(await dialog().findByText("is wrong, or was already used")).toBeTruthy();
    await user.clear(dialog().getByLabelText("Six-digit code"));
    await user.type(dialog().getByLabelText("Six-digit code"), `${CODE}{Enter}`);
    expect(await screen.findByRole("dialog", { name: "Save your recovery codes" })).toBeTruthy();
    await user.click(dialog().getByRole("button", { name: "I have saved them" }));
    expect(await screen.findByText(/Recovery codes left: 2/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Change the application" })).toBeTruthy();
  });

  it("may give up", async () => {
    const { user } = openAccount({ active: true, recovery_codes: 1 });
    await user.click(await screen.findByRole("button", { name: "Change the application" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does not propose what the administrator does not accept", async () => {
    openAccount();
    await screen.findByLabelText("Current password");
    expect(screen.queryByText("Authenticator application")).toBeNull();
  });
});

function openSettings(methods: Factor[] = [], available: Factor[] = ["app", "email"]) {
  const api = new FakeAdminApi();
  api.secondFactor = { methods, available, users_without_email: 2 };
  return openPortal("second-factor", api);
}

describe("an administrator", () => {
  it("chooses what is required", async () => {
    const { api, user } = openPortal("users");
    await user.click(await screen.findByRole("link", { name: "Require a second factor." }));
    expect(await screen.findByText("Without any method, a password is enough.")).toBeTruthy();
    await user.click(screen.getByLabelText("Code by email"));
    expect(screen.getByText("Users without email address: 1.")).toBeTruthy();
    await user.click(screen.getByLabelText("Authenticator application"));
    expect(screen.queryByText(/Users without email address/)).toBeNull();
    expect(screen.getByText(/unless they add an application/)).toBeTruthy();
    await user.click(screen.getByLabelText("Code by email"));
    expect(screen.getByText(/the next time that they sign in/)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("The two-factor authentication is saved.")).toBeTruthy();
    expect(api.secondFactor.methods).toEqual(["app"]);
  });

  it("only chooses what the control plane can check", async () => {
    openSettings([], []);
    const app = await screen.findByLabelText<HTMLInputElement>("Authenticator application");
    expect(app.disabled).toBe(true);
    expect(screen.getByLabelText<HTMLInputElement>("Code by email").disabled).toBe(true);
    expect(screen.getByText(/Needs SOAIG_SMTP_SERVER/)).toBeTruthy();
  });

  it("removes a method that stopped working", async () => {
    const { api, user } = openSettings(["email"], ["app"]);
    await user.click(await screen.findByLabelText("Code by email"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.secondFactor.methods).toEqual([]));
  });

  it("learns why a choice is refused", async () => {
    const { api, user } = openSettings(["email"]);
    const message = "would lock you out: your account has no email address";
    api.fail("PUT /v1/second-factor", 422, "The object is not valid.", [{ path: "methods", message }]);
    await user.click(await screen.findByRole("button", { name: "Save" }));
    expect(await screen.findByText(message)).toBeTruthy();
  });

  it("learns why the settings cannot be read", async () => {
    const api = new FakeAdminApi();
    api.fail("GET /v1/second-factor", 500, "The control plane hit an unexpected error.");
    openPortal("second-factor", api);
    expect(await screen.findByText("The control plane hit an unexpected error.")).toBeTruthy();
  });

  it("removes the application that somebody lost", async () => {
    const api = new FakeAdminApi();
    api.users = api.users.map((user) => ({ ...user, authenticator: user.name === "alice" }));
    const { user } = openPortal("users/alice", api);
    await user.click(await screen.findByRole("button", { name: "Remove the application" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Remove the application" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(await screen.findByText("The application of alice is removed.")).toBeTruthy();
    expect(api.requests).toContain("DELETE /v1/users/alice/authenticator");
    await waitFor(() => expect(screen.queryByRole("button", { name: "Remove the application" })).toBeNull());
  });

  it("finds the settings from the audit log", async () => {
    const api = new FakeAdminApi();
    const change = { id: 1, at: "2026-12-21T12:00:00Z", author: "bob", action: "update" } as const;
    api.auditLog = [{ ...change, kind: "second_factor", name: "second-factor" }];
    openPortal("audit", api);
    const link = await screen.findByRole("link", { name: "second_factor/second-factor" });
    expect(link.getAttribute("href")).toBe("/portal/second-factor");
  });
});
