import { act, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ServiceActivity } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";
import { toCall } from "./publish";

const called = (more: Partial<ServiceActivity> = {}): ServiceActivity => ({
  workspace: "default",
  name: "hello",
  state: "ok",
  requests: 1,
  errors: 0,
  ...more,
});

function emptyWorkspace() {
  const api = new FakeAdminApi();
  for (const objects of Object.values(api.objects)) objects.length = 0;
  return api;
}

const named = (api: FakeAdminApi, kind: keyof FakeAdminApi["objects"]) =>
  api.objects[kind].map(({ id, workspace, created_at, updated_at, ...document }) => document);

describe("a guided publication", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it("starts from the first page, and protects a sample", async () => {
    const { api, user } = openPortal("", emptyWorkspace());
    await user.click(await screen.findByRole("link", { name: "Publish an API" }));
    await user.click(await screen.findByLabelText("A sample"));
    expect(screen.queryByLabelText("Address of the API")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Publish" }));

    const title = await screen.findByRole("heading", { name: "Your API is published" });
    expect(document.activeElement).toBe(title);
    const key = "soaig_secret";
    expect(screen.getByText(key)).toBeTruthy();
    expect(screen.getByText(`curl -H 'X-API-Key: ${key}' 'http://localhost:8000/hello'`)).toBeTruthy();
    expect(named(api, "services")).toEqual([{ name: "hello", host: "sample.invalid" }]);
    expect(named(api, "routes")).toEqual([{ name: "hello", service: "hello", paths: ["/hello"] }]);
    expect(named(api, "plugins")).toMatchObject([
      { name: "hello-key-auth", plugin: "key-auth", service: "hello" },
      { name: "hello-mock", plugin: "mock", service: "hello" },
    ]);
    expect(named(api, "keys")).toMatchObject([{ name: "hello-key", consumer: "hello-client" }]);

    expect(screen.getByText('{"message": "Hello from Soaig"}')).toBeTruthy();
    expect(screen.queryByText("Waiting for the first call…")).toBeNull();
  });

  it("waits for the first call of a real API, until it goes well", async () => {
    const { api, user } = openPortal("w/default/+publish");
    await user.type(await screen.findByLabelText("Address of the API"), "http://orders");
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByText("Waiting for the first call…")).toBeTruthy();
    api.activity.services = [called({ state: "error", errors: 1, last_error_status: 504 })];
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    expect(await screen.findByText(/^Status 504\./)).toBeTruthy();
    api.activity.services = [called()];
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    expect(await screen.findByText("The first call arrived.")).toBeTruthy();
  });

  it("keeps what the workspace holds, and may stay open to everyone", async () => {
    const { api, user } = openPortal("w/default/+publish");
    await user.type(await screen.findByLabelText("Address of the API"), "https://API.example.com:8443/v2/");
    const path = screen.getByLabelText("Public path");
    await user.clear(path);
    await user.type(path, "/shop/carts");
    await user.click(screen.getByLabelText("Everyone"));
    await user.click(screen.getByRole("button", { name: "Publish" }));

    expect(await screen.findByText("curl 'http://localhost:8000/shop/carts'")).toBeTruthy();
    expect(screen.queryByText("Copy this key now")).toBeNull();
    expect(named(api, "services").map(({ name }) => name)).toEqual(["orders", "shop-carts"]);
    expect(named(api, "services")[1]).toEqual({
      name: "shop-carts",
      protocol: "https",
      host: "api.example.com",
      port: 8443,
      path: "/v2",
    });
    expect(api.requests.some((request) => request.startsWith("POST"))).toBe(false);
  });

  it("refuses the name of another object", async () => {
    const { api, user } = openPortal("w/default/+publish");
    await user.click(await screen.findByLabelText("A sample"));
    const path = screen.getByLabelText("Public path");
    await user.clear(path);
    await user.type(path, "/orders{Enter}");
    expect(await screen.findByText(/already has the name of this path/)).toBeTruthy();
    expect(api.requests.some((request) => request.startsWith("PUT"))).toBe(false);
  });

  it("uses the domain of the workspace, and tells when the calls are not known", async () => {
    const api = emptyWorkspace();
    api.hosts.default = ["ann.apis.example.com"];
    const { user } = openPortal("w/default/services", api);
    await user.click(await screen.findByRole("link", { name: "Publish an API" }));
    await user.type(await screen.findByLabelText("Address of the API"), "http://orders");
    const path = screen.getByLabelText("Public path");
    await user.clear(path);
    await user.type(path, "/");
    api.fail("GET /v1/activity", 500, "Something failed.");
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByText(/'https:\/\/ann\.apis\.example\.com\/'$/)).toBeTruthy();
    expect(named(api, "services")).toEqual([{ name: "api", protocol: "http", host: "orders" }]);
    await waitFor(() => expect(screen.queryByText("Something failed.")).toBeTruthy());
  });

  it("is not for those who only read", async () => {
    const api = emptyWorkspace();
    api.signInAs({ name: "alice", administrator: false, roles: { "*": "viewer" } });
    const { user } = openPortal("w/default/+publish", api);
    expect(await screen.findByText("You may read this workspace, not change it.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Publish" })).toBeNull();
    await user.click(screen.getByRole("link", { name: "Fleet" }));
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Publish an API" })).toBeNull();
  });
});

it("writes a call without a double slash", () => {
  expect(toCall("https://a.example/", { name: "x", path: "/x" })).toBe("curl 'https://a.example/x'");
});
