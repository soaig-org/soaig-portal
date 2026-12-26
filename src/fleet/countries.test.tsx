import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { gateway } from "../testing/fixtures";
import { openPortal } from "../testing/openPortal";
import { requestsByCountry } from "./countries";

const TITLE = "Requests by country, in the last hour";

function apiWithCountries() {
  const api = new FakeAdminApi();
  api.gateways = [gateway(), gateway({ name: "pay.1", cluster: "payments" })];
  api.countries = [
    { workspace: "default", country: "FR", requests: 500 },
    { workspace: "default", country: "XX", requests: 200 },
    { workspace: "staging", cluster: "payments", country: "FR", requests: 100 },
    { workspace: "staging", cluster: "payments", country: "JP", requests: 200 },
  ];
  return api;
}

const section = async () => (await screen.findByText(TITLE)).closest("section") as HTMLElement;
const rowsOf = (element: HTMLElement) =>
  within(element)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent).join(" "));

describe("requestsByCountry", () => {
  it("adds the workspaces and the clusters, the largest first", () => {
    expect(requestsByCountry(apiWithCountries().countries)).toEqual([
      { code: "FR", requests: 600 },
      { code: "XX", requests: 200 },
      { code: "JP", requests: 200 },
    ]);
  });
});

describe("CountryTraffic", () => {
  it("comes after what may need attention: the workspaces and the gateways", async () => {
    openPortal("", apiWithCountries());
    const map = await section();
    const tables = [
      await screen.findByRole("table", { name: "Workspaces" }),
      screen.getByRole("table", { name: "Gateways" }),
    ];
    for (const table of tables)
      expect(table.compareDocumentPosition(map) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the countries of the fleet, then of a cluster", async () => {
    const { user } = openPortal("", apiWithCountries());
    expect(rowsOf(await section())).toEqual(["France 600 60%", "Unknown country 200 20%", "Japan 200 20%"]);
    await user.selectOptions(screen.getByRole("combobox", { name: "Cluster" }), "payments");
    expect(rowsOf(await section())).toEqual(["Japan 200 66.7%", "France 100 33.3%"]);
  });

  it("draws a disc on each known country, and names it under the pointer", async () => {
    openPortal("", apiWithCountries());
    const discs = (await section()).querySelectorAll("circle");
    expect(discs).toHaveLength(2);
    // A third of the requests is a third of the area.
    const [france, japan] = [...discs].map(({ style }) =>
      Number.parseFloat(style.getPropertyValue("--radius")),
    );
    expect(((japan ?? 0) / (france ?? 1)) ** 2).toBeCloseTo(1 / 3);

    fireEvent.pointerEnter(discs[1] as SVGCircleElement);
    expect(screen.getByText("200 requests, 20%")).toBeTruthy();
    expect(screen.getByRole("row", { name: /Japan/ }).dataset.selected).toBe("true");
    fireEvent.pointerLeave(discs[1] as SVGCircleElement);
    expect(screen.queryByText("200 requests, 20%")).toBeNull();

    fireEvent.pointerEnter(screen.getByRole("row", { name: /France/ }));
    expect(screen.getByText("600 requests, 60%")).toBeTruthy();
    fireEvent.pointerLeave(screen.getByRole("row", { name: /France/ }));
    expect(screen.queryByText("600 requests, 60%")).toBeNull();
  });

  it("follows the traffic, and stays away until there is some", async () => {
    vi.useFakeTimers();
    const { api } = openPortal();
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(screen.getByText("Gateways")).toBeTruthy();
    expect(screen.queryByText(TITLE)).toBeNull();
    api.countries = [{ workspace: "default", country: "FR", requests: 1 }];
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(screen.getByText(TITLE)).toBeTruthy();
  });

  it("lists a country that the map does not know", async () => {
    const api = new FakeAdminApi();
    api.countries = [{ workspace: "default", country: "AQ", requests: 1 }];
    openPortal("", api);
    expect(rowsOf(await section())).toEqual(["Antarctica 1 100%"]);
  });

  it("tells when the countries cannot be read", async () => {
    const api = new FakeAdminApi();
    api.fail("GET /v1/traffic/countries", 500, "The countries are lost.");
    openPortal("", api);
    expect(await screen.findByText("The countries are lost.")).toBeTruthy();
  });
});
