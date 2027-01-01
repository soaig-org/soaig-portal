import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { App } from "./App";

/** The page cannot change its own host: only the simulated browser can. */
const browseTo = (url: string) =>
  (globalThis as unknown as { jsdom: { reconfigure(to: { url: string }): void } }).jsdom.reconfigure({ url });

const home = location.href;
afterEach(() => browseTo(home));

function openDoor(fragment = "", api = new FakeAdminApi()) {
  history.replaceState(null, "", `/portal/${fragment}`);
  render(<App />);
  return { api, user: userEvent.setup() };
}

it("chooses a name and a password with the link, and enters", async () => {
  const { api, user } = openDoor("#admin-link=soaig_code");
  expect(screen.getByRole("heading", { name: "Choose your name and your password" })).toBeTruthy();
  expect(document.title).toBe("Choose your name and your password · Soaig");
  expect(location.hash).toBe("");
  await user.type(screen.getByLabelText("Name"), " ada ");
  await user.type(screen.getByLabelText("Password"), "a long password");
  const again = screen.getByLabelText("The same password again");
  await user.type(again, "a long passwort{Enter}");
  expect(await screen.findByText("The two passwords are different.")).toBeTruthy();
  expect(api.bodies).toEqual([]);
  await user.type(again, "{Backspace}d{Enter}");
  expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
  expect(JSON.parse(api.bodies[0] ?? "")).toEqual({
    code: "soaig_code",
    name: "ada",
    password: "a long password",
  });
});

it("says how to get a link while nobody has an account, then opens it in the same tab", async () => {
  const api = new FakeAdminApi();
  api.users = [];
  openDoor("", api);
  expect(await screen.findByRole("heading", { name: "Create the first administrator" })).toBeTruthy();
  expect(screen.getByText(/soaig-control-plane admin-link$/)).toBeTruthy();
  expect(screen.queryByLabelText("Password")).toBeNull();
  act(() => {
    location.hash = "admin-link=soaig_code";
  });
  const title = await screen.findByRole("heading", { name: "Choose your name and your password" });
  expect(document.activeElement).toBe(title);
});

it("keeps the form when the fragment changes to something else", async () => {
  openDoor("#admin-link=soaig_code");
  act(() => {
    location.hash = "other";
  });
  await waitFor(() => expect(location.hash).toBe("#other"));
  expect(screen.getByRole("heading", { name: "Choose your name and your password" })).toBeTruthy();
});

it("only proposes the administrator token when the control plane has one", async () => {
  const api = new FakeAdminApi();
  api.adminToken = false;
  openDoor("", api);
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: "Sign in with the administrator token" })).toBeNull(),
  );
  expect(screen.getByLabelText("Password")).toBeTruthy();
});

it("asks for nothing in HTTP from another machine, even with the link", async () => {
  browseTo("http://soaig.example/portal/");
  const { api } = openDoor("#admin-link=soaig_code");
  expect(await screen.findByText(/only lets people sign in over HTTPS/)).toBeTruthy();
  expect(screen.queryByLabelText("Password")).toBeNull();
  expect(api.bodies).toEqual([]);
});
