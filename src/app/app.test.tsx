import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n";
import { FakeAdminApi, KEY, PASSWORD, TOKEN } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";
import { App } from "./App";
import { ClearWarning, OnlyInHttps } from "./ClearWarning";

describe("session", () => {
  function openDoor() {
    const api = new FakeAdminApi();
    render(<App />);
    return { api, user: userEvent.setup() };
  }

  it("opens with a name and a password, and closes on demand", async () => {
    const { api, user } = openDoor();
    await user.type(screen.getByLabelText("Username or email"), "alice");
    await user.type(screen.getByLabelText("Password"), "wrong{Enter}");
    expect(await screen.findByText("The name or the password is wrong.")).toBeTruthy();
    await user.clear(screen.getByLabelText("Password"));
    await user.type(screen.getByLabelText("Password"), `${PASSWORD}{Enter}`);
    expect(await screen.findByRole("link", { name: "My account, alice" })).toBeTruthy();
    // A script of the page only finds the half of the token that means nothing.
    expect(Object.entries(sessionStorage)).toEqual([["soaig.session", KEY]]);
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(screen.getByLabelText("Password")).toBeTruthy();
    expect(sessionStorage.length).toBe(0);
    expect(api.requests).toContain("DELETE /v1/session");
  });

  it("opens with the administrator token", async () => {
    const { user } = openDoor();
    await user.click(screen.getByRole("button", { name: "Sign in with the administrator token" }));
    await user.type(screen.getByLabelText("Administrator token"), "wrong{Enter}");
    expect(await screen.findByText("This token is not the one of the control plane.")).toBeTruthy();
    await user.clear(screen.getByLabelText("Administrator token"));
    await user.type(screen.getByLabelText("Administrator token"), `${TOKEN}{Enter}`);
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
  });

  it("closes even when the control plane does not answer", async () => {
    const { api, user } = openPortal();
    api.fail("DELETE /v1/session", 503, "Not now.");
    await user.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(screen.getByRole("button", { name: "Sign in" })).toBeTruthy();
  });

  it.each(["name and password", "administrator token"])("explains a failure with the %s", async (way) => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError()));
    render(<App />);
    if (way === "administrator token") {
      await userEvent.click(screen.getByRole("button", { name: /administrator token/ }));
      await userEvent.type(screen.getByLabelText("Administrator token"), "a{Enter}");
    } else {
      await userEvent.type(screen.getByLabelText("Username or email"), "a");
      await userEvent.type(screen.getByLabelText("Password"), "a{Enter}");
    }
    expect(await screen.findByText("The control plane does not answer.")).toBeTruthy();
  });

  it("does not show the portal without the rights of the caller", async () => {
    const api = new FakeAdminApi();
    api.fail("GET /v1/me", 500, "Something failed.");
    const { user } = openPortal("", api);
    expect(await screen.findByText("Something failed.")).toBeTruthy();
    expect(screen.queryByRole("navigation")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
  });

  it("ends when the token is no longer accepted", async () => {
    const api = new FakeAdminApi();
    api.fail("GET /v1/data-planes", 401, "A valid administrator token is required.");
    openPortal("", api);
    expect(await screen.findByText("The session has ended. Sign in again.")).toBeTruthy();
  });
});

describe("a session with a limit of inactivity", () => {
  const MINUTE = 60_000;
  const told = (api: FakeAdminApi) => api.requests.filter((request) => request === "GET /v1/me").length;
  const pass = (minutes: number) => act(() => vi.advanceTimersByTimeAsync(minutes * MINUTE));
  afterEach(() => void vi.useRealTimers());

  async function openWithLimit(idle_minutes?: number) {
    vi.useFakeTimers();
    const api = new FakeAdminApi();
    api.me.idle_minutes = idle_minutes;
    openPortal("", api);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(screen.getByRole("heading", { name: "Fleet" })).toBeTruthy();
    return api;
  }

  it("ends when nobody touches the portal", async () => {
    const api = await openWithLimit(10);
    await pass(9);
    expect(api.requests).not.toContain("DELETE /v1/session");
    expect(told(api)).toBe(1);
    await pass(1);
    expect(screen.getByText("The session has ended. Sign in again.")).toBeTruthy();
    expect(api.requests).toContain("DELETE /v1/session");
  });

  it("lasts as long as somebody uses it, and tells the control plane", async () => {
    const api = await openWithLimit(10);
    await pass(9);
    fireEvent.keyDown(document.body);
    await pass(9);
    expect(screen.getByRole("heading", { name: "Fleet" })).toBeTruthy();
    expect(told(api)).toBe(2);
  });

  it("does not start again when the machine wakes up", async () => {
    await openWithLimit(10);
    vi.setSystemTime(Date.now() + 60 * MINUTE);
    fireEvent.pointerMove(document.body);
    await pass(1);
    expect(screen.getByText("The session has ended. Sign in again.")).toBeTruthy();
  });

  it("does not end without a limit", async () => {
    await openWithLimit();
    await pass(60);
    expect(screen.getByRole("heading", { name: "Fleet" })).toBeTruthy();
  });
});

describe("the sign in in HTTP", () => {
  const warning = /This page is not in HTTPS/;

  it.each([
    ["http://soaig.example", true],
    ["https://soaig.example", false],
    ["http://localhost:8001", false],
    ["http://127.0.0.1:8001", false],
    ["http://[::1]:8001", false],
  ])("at %s, warns: %s", (address, warns) => {
    render(
      <I18nProvider>
        <ClearWarning address={new URL(address)} />
      </I18nProvider>,
    );
    expect(screen.queryByText(warning) !== null).toBe(warns);
  });

  it.each([
    ["http://soaig.example", true, false],
    ["http://soaig.example", false, true],
    ["https://soaig.example", true, true],
    ["http://localhost:8001", true, true],
  ])("at %s, when HTTPS is required: %s, asks for a password: %s", (address, required, asks) => {
    render(
      <I18nProvider>
        <OnlyInHttps required={required} address={new URL(address)}>
          the form
        </OnlyInHttps>
      </I18nProvider>,
    );
    expect(screen.queryByText("the form") !== null).toBe(asks);
    expect(screen.queryByText(/only lets people sign in over HTTPS/) === null).toBe(asks);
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

it("shows only the version of the control plane under the menu of every page", async () => {
  openPortal("workspaces");
  const footer = await screen.findByRole("contentinfo");
  expect(footer.textContent).toBe("Control plane 0.4.0");
  expect(footer.previousElementSibling).toBe(screen.getByRole("navigation", { name: "Main" }));
  expect(screen.getAllByText("0.4.0")).toHaveLength(1);
  expect(screen.queryByText(/Gateways synchronized/)).toBeNull();
});

it("puts the clusters right after the infrastructure in the menu", async () => {
  openPortal();
  const menu = within(await screen.findByRole("navigation", { name: "Main" }));
  const labels = menu.getAllByRole("link").map((link) => link.textContent?.trim());
  expect(labels.slice(0, 4)).toEqual(["Fleet", "Infrastructure", "Clusters", "Security"]);
});

it("keeps the entry of the current page in view in the menu", async () => {
  const show = vi.spyOn(Element.prototype, "scrollIntoView");
  const { user } = openPortal();
  await user.click(await screen.findByRole("link", { name: "Audit log" }));
  await waitFor(() =>
    expect(show.mock.contexts.at(-1)).toBe(screen.getByRole("link", { name: "Audit log" })),
  );
});

it("opens and closes the menu of small windows", async () => {
  const { user } = openPortal();
  const menu = await screen.findByRole("button", { name: "Menu" });
  await user.click(menu);
  expect(menu.getAttribute("aria-expanded")).toBe("true");
  await user.click(screen.getByRole("link", { name: "Routes" }));
  expect(menu.getAttribute("aria-expanded")).toBe("false");
});

it("reduces the menu to its icons, and remembers it", async () => {
  const { user } = openPortal();
  await user.click(await screen.findByRole("button", { name: "Reduce the menu" }));
  expect(screen.getByRole("link", { name: "Routes" }).title).toBe("Routes");
  cleanup();
  openPortal();
  await user.click(await screen.findByRole("button", { name: "Widen the menu" }));
  expect(screen.getByRole("link", { name: "Routes" }).title).toBe("");
  expect(screen.getByRole("button", { name: "Reduce the menu" })).toBeTruthy();
});

describe("full screen", () => {
  /** jsdom has no full screen. */
  function allowFullScreen() {
    const show = (element: Element | null) => async () => {
      Object.assign(document, { fullscreenElement: element });
      document.dispatchEvent(new Event("fullscreenchange"));
    };
    Object.assign(document, { fullscreenEnabled: true, exitFullscreen: show(null) });
    document.documentElement.requestFullscreen = show(document.documentElement);
  }

  afterEach(() => {
    for (const name of ["fullscreenEnabled", "fullscreenElement", "exitFullscreen"])
      Reflect.deleteProperty(document, name);
    Reflect.deleteProperty(document.documentElement, "requestFullscreen");
  });

  it("opens and closes from the header", async () => {
    allowFullScreen();
    const { user } = openPortal();
    await user.click(await screen.findByRole("button", { name: "Full screen" }));
    expect(document.fullscreenElement).toBe(document.documentElement);
    await user.click(screen.getByRole("button", { name: "Leave the full screen" }));
    expect(document.fullscreenElement).toBeNull();
    expect(screen.getByRole("button", { name: "Full screen" })).toBeTruthy();
  });

  it("is not offered by a browser that cannot", async () => {
    openPortal();
    await screen.findByRole("button", { name: "Sign out" });
    expect(screen.queryByRole("button", { name: "Full screen" })).toBeNull();
  });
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
    await user.keyboard("{ArrowUp}{ArrowDown}{ArrowDown}{ArrowDown}");
    const results = within(screen.getByRole("listbox"));
    expect(results.getByRole("option", { selected: true }).textContent).toContain("Clusters");
    await user.click(results.getByRole("option", { name: "Routes" }));
    expect(location.pathname).toBe("/portal/w/default/routes");
  });

  it("closes with Escape and tells when nothing matches", async () => {
    const { user } = openPortal();
    await user.click(await screen.findByRole("button", { name: /Go to/ }));
    await user.type(screen.getByRole("combobox", { name: /Search a page/ }), "zzz{Enter}");
    expect(within(screen.getByRole("dialog")).getByRole("status").textContent).toBe("Nothing matches “zzz”.");
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("focus", () => {
  it("goes to the title of the page that a link opens", async () => {
    const { user } = openPortal();
    await screen.findByRole("heading", { name: "Fleet" });
    expect(document.activeElement).toBe(document.body);
    await user.click(screen.getByRole("link", { name: "Routes" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Routes" }));
  });

  it("stays on the list that changes the page", async () => {
    const { user } = openPortal();
    await screen.findByRole("option", { name: "staging" });
    const list = screen.getByLabelText("Workspace");
    await user.selectOptions(list, "staging");
    await screen.findByRole("heading", { name: "Services" });
    expect(document.activeElement).toBe(list);
  });
});

describe("menu of a small screen", () => {
  const isOpen = () => screen.getByRole("button", { name: "Menu" }).getAttribute("aria-expanded");

  it("closes with Escape, or when the focus reaches the page behind it", async () => {
    const { user } = openPortal();
    const button = await screen.findByRole("button", { name: "Menu" });
    await user.click(button);
    expect(isOpen()).toBe("true");
    await user.keyboard("{Escape}");
    expect(isOpen()).toBe("false");
    await user.click(button);
    act(() => screen.getByRole("main").focus());
    expect(isOpen()).toBe("false");
  });
});
