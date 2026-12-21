import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FakeAdminApi, TOKEN } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";
import { App } from "./App";

describe("session", () => {
  it("opens with the right token and closes on demand", async () => {
    new FakeAdminApi();
    render(<App />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Administrator token"), "wrong{Enter}");
    expect(await screen.findByText("This token is not the one of the control plane.")).toBeTruthy();
    await user.clear(screen.getByLabelText("Administrator token"));
    await user.type(screen.getByLabelText("Administrator token"), `${TOKEN}{Enter}`);
    await user.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(screen.getByLabelText("Administrator token")).toBeTruthy();
    expect(sessionStorage.length).toBe(0);
  });

  it("explains a failure that is not about the token", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError()));
    render(<App />);
    await userEvent.type(screen.getByLabelText("Administrator token"), "a{Enter}");
    expect(await screen.findByText("The control plane does not answer.")).toBeTruthy();
  });

  it("ends when the token is no longer accepted", async () => {
    const api = new FakeAdminApi();
    api.fail("GET /v1/data-planes", 401, "A valid administrator token is required.");
    openPortal("", api);
    expect(await screen.findByText("The session has ended. Sign in again.")).toBeTruthy();
  });
});

describe("preferences", () => {
  it("changes the language", async () => {
    const { user } = openPortal();
    await user.selectOptions(await screen.findByLabelText("Language"), "fr");
    expect(screen.getByRole("heading", { name: "Flotte" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("fr");
    expect(localStorage.getItem("soaig.language")).toBe("fr");
  });

  it("starts in English for a language that is not available", async () => {
    localStorage.setItem("soaig.language", "xx");
    openPortal();
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
  });

  it("changes the theme", async () => {
    const { user } = openPortal();
    await user.selectOptions(await screen.findByLabelText("Theme"), "dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    await user.selectOptions(screen.getByLabelText("Theme"), "system");
    expect(document.documentElement.style.colorScheme).toBe("light dark");
  });
});

it("opens and closes the menu of small windows", async () => {
  const { user } = openPortal();
  const menu = await screen.findByRole("button", { name: "Menu" });
  await user.click(menu);
  expect(menu.getAttribute("aria-expanded")).toBe("true");
  await user.click(screen.getByRole("link", { name: "Routes" }));
  expect(menu.getAttribute("aria-expanded")).toBe("false");
});

it("says that a page does not exist", async () => {
  openPortal("nowhere");
  expect(await screen.findByText("This page does not exist")).toBeTruthy();
});

it("hides a confirmation after a while", async () => {
  vi.useFakeTimers();
  openPortal("w/default/consumers/mobile-app");
  await act(() => vi.advanceTimersByTimeAsync(10));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await act(() => vi.advanceTimersByTimeAsync(10));
  expect(screen.getByText(/mobile-app is saved/)).toBeTruthy();
  await act(() => vi.advanceTimersByTimeAsync(6_000));
  expect(screen.queryByText(/mobile-app is saved/)).toBeNull();
});

describe("command palette", () => {
  it("opens an object from the keyboard", async () => {
    const { user } = openPortal();
    await screen.findByRole("heading", { name: "Fleet" });
    await user.keyboard("k{Control>}k{/Control}");
    await user.type(await screen.findByRole("combobox", { name: /Search a page/ }), "mobile key");
    await screen.findByRole("option", { name: /mobile-key/ });
    await user.keyboard("{Enter}");
    expect(location.pathname).toBe("/portal/w/default/keys/mobile-key");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("moves with the arrows and opens with a click", async () => {
    const { user } = openPortal();
    await user.click(await screen.findByRole("button", { name: /Go to/ }));
    await user.keyboard("{ArrowUp}{ArrowDown}{ArrowDown}");
    const results = within(screen.getByRole("listbox"));
    expect(results.getByRole("option", { selected: true }).textContent).toContain("Services");
    await user.click(results.getByRole("option", { name: "Routes" }));
    expect(location.pathname).toBe("/portal/w/default/routes");
  });

  it("closes with Escape and tells when nothing matches", async () => {
    const { user } = openPortal();
    await user.click(await screen.findByRole("button", { name: /Go to/ }));
    await user.type(screen.getByRole("combobox", { name: /Search a page/ }), "zzz{Enter}");
    expect(screen.getByText("Nothing matches “zzz”.")).toBeTruthy();
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
