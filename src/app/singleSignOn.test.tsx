import { createHash } from "node:crypto";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { prepareSignIn, takeAnswer } from "../api/singleSignOn";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { App } from "./App";

function comeBack(fragment: string) {
  history.replaceState(null, "", `/portal/#${fragment}`);
  render(<App />);
}

it("sends the hash of a text that only this tab knows", async () => {
  const address = await prepareSignIn();
  const { verifier } = JSON.parse(sessionStorage.getItem("soaig.sign-in") ?? "{}");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  expect(verifier).toMatch(/^[\w-]{43}$/);
  expect(address).toBe(`/v1/session/oidc?challenge=${challenge}`);
});

it("proposes the identity provider when there is one", async () => {
  new FakeAdminApi().provider = "Company";
  render(<App />);
  expect(await screen.findByRole("button", { name: "Sign in with Company" })).toBeTruthy();
  expect(screen.getByLabelText("Password")).toBeTruthy();
});

it("opens the session, and the page asked for at the beginning", async () => {
  const api = new FakeAdminApi();
  history.replaceState(null, "", "/portal/users?a=b");
  await prepareSignIn();
  comeBack("code=good");
  expect(await screen.findByRole("heading", { name: "Users" })).toBeTruthy();
  expect(location.pathname + location.search + location.hash).toBe("/portal/users?a=b");
  expect(sessionStorage.getItem("soaig.sign-in")).toBeNull();
  expect(JSON.parse(api.bodies[0] ?? "")).toMatchObject({ code: "good" });
});

it("shows why the control plane refuses a code", async () => {
  new FakeAdminApi();
  await prepareSignIn();
  comeBack("code=used");
  expect(await screen.findByText("The name or the password is wrong.")).toBeTruthy();
});

it("refuses a code that this tab did not ask for", async () => {
  const api = new FakeAdminApi();
  comeBack("code=good");
  expect(await screen.findByText(/began in another tab/)).toBeTruthy();
  expect(api.requests).not.toContain("POST /v1/session");
});

it.each([
  ["no_role", /None of your groups/],
  ["name_taken", /Another account/],
  ["expired", /took too long/],
  ["provider_refused", /identity provider refused/],
  ["something_else", /identity provider refused/],
])("explains the refusal %s", async (reason, text) => {
  new FakeAdminApi();
  comeBack(`error=${reason}`);
  expect(await screen.findByText(text)).toBeTruthy();
  expect(location.hash).toBe("");
  expect(takeAnswer()).toBeUndefined();
});
