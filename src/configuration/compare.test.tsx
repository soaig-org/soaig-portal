import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { stored } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";

const PATH = "w/default/+compare";
const cellsOf = (row: HTMLElement) =>
  within(row)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);

it("shows what differs between two workspaces, and changes nothing", async () => {
  const api = new FakeAdminApi();
  api.types = { default: "production", staging: "non-production" };
  api.hosts.default = ["shop.example.com"];
  api.objectsOf.staging = {
    services: [stored("orders", { protocol: "http", host: "orders.test", port: 8080, path: "/" })],
    routes: [...api.objects.routes, stored("draft", { service: "orders" })],
    keys: [],
  };
  openPortal(PATH, api);

  const services = await screen.findByRole("table", { name: "Services" });
  expect(cellsOf(within(services).getByRole("row", { name: /orders/ }))).toEqual([
    "host",
    "orders.internal",
    "orders.test",
  ]);
  const routes = screen.getByRole("table", { name: "Routes" });
  expect(cellsOf(within(routes).getByRole("row", { name: /draft/ }))).toEqual(["", "Missing", "Present"]);
  expect(within(routes).getByRole("link", { name: "draft" }).getAttribute("href")).toBe(
    "/portal/w/staging/routes/draft",
  );
  const keys = screen.getByRole("table", { name: "API keys" });
  expect(cellsOf(within(keys).getByRole("row", { name: /mobile-key/ }))).toEqual(["", "Present", "Missing"]);
  const settings = screen.getByRole("table", { name: "Workspace" });
  expect(cellsOf(within(settings).getByRole("row", { name: /Domains/ }))).toEqual([
    "hosts.0",
    "shop.example.com",
    "Not set",
  ]);
  expect(screen.queryByRole("table", { name: "Upstreams" })).toBeNull();
  expect(api.requests.filter((request) => !request.startsWith("GET"))).toEqual([]);
});

it("says that two workspaces are the same", async () => {
  openPortal(PATH);
  expect(await screen.findByText("No difference")).toBeTruthy();
});

it("asks which one to compare when there are several, then keeps it in the address", async () => {
  const api = new FakeAdminApi();
  api.workspaces.push("shop");
  const { user } = openPortal("w/default/+configuration", api);
  await user.click(await screen.findByRole("link", { name: "Compare" }));
  const choice = await screen.findByLabelText<HTMLSelectElement>("Compare default with");
  expect(choice.value).toBe("");
  await user.selectOptions(choice, "shop");
  expect(await screen.findByText("No difference")).toBeTruthy();
  expect(location.search).toBe("?with=shop");

  // The menu chooses the first one. It never compares a workspace with itself.
  await user.selectOptions(screen.getByRole("combobox", { name: "Workspace" }), "shop");
  expect(location.pathname + location.search).toBe("/portal/w/shop/+compare?with=default");
  await user.selectOptions(screen.getByRole("combobox", { name: "Workspace" }), "staging");
  expect(location.pathname + location.search).toBe("/portal/w/staging/+compare?with=default");
});

it("says when a workspace cannot be read", async () => {
  openPortal(`${PATH}?with=secret`);
  expect(await screen.findByText(/One of these workspaces does not exist/)).toBeTruthy();
});

it("shows why the objects cannot be read", async () => {
  const api = new FakeAdminApi();
  api.fail("GET /v1/workspaces/staging/routes?limit=1000", 500, "Something failed.");
  openPortal(PATH, api);
  expect(await screen.findByText("Something failed.")).toBeTruthy();
});
