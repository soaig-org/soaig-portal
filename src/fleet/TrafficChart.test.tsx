import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n";
import { niceCeiling, TrafficChart } from "./TrafficChart";

describe("niceCeiling", () => {
  it.each([
    [0, 1],
    [1.2, 2],
    [12, 20],
    [400, 500],
    [900, 1000],
  ])("rounds %d up to %d", (value, expected) => expect(niceCeiling(value)).toBe(expected));
});

describe("TrafficChart", () => {
  const minute = 60_000;
  const points = [
    { at: 0, total: 1, errors: 0 },
    { at: 5 * minute, total: 30, errors: 2 },
    { at: 10 * minute, total: 60, errors: 0 },
  ];

  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 50));
  });

  const show = (shown = points) => render(<TrafficChart points={shown} />, { wrapper: I18nProvider });

  it("waits for two points", () => {
    show(points.slice(0, 1));
    expect(screen.getByText(/The chart starts/)).toBeTruthy();
  });

  it("reads the point under the pointer", () => {
    show();
    const plot = screen.getByRole("slider");
    // jsdom has no PointerEvent: a mouse event carries the same position.
    fireEvent(plot, new MouseEvent("pointermove", { bubbles: true, clientX: 52 }));
    expect(screen.getByText("30 req/s")).toBeTruthy();
    expect(screen.getByText("2 req/s of errors 5xx")).toBeTruthy();
    fireEvent(plot, new MouseEvent("pointerout", { bubbles: true }));
    expect(screen.queryByText("30 req/s")).toBeNull();
  });

  it("closes with Escape what hides the chart", () => {
    show();
    const plot = screen.getByRole("slider");
    fireEvent(plot, new MouseEvent("pointermove", { bubbles: true, clientX: 52 }));
    fireEvent.keyDown(document.body, { key: "a" });
    expect(screen.getByText("30 req/s")).toBeTruthy();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByText("30 req/s")).toBeNull();
  });

  it("reads the points with the arrow keys", () => {
    show();
    const plot = screen.getByRole("slider");
    expect(plot.getAttribute("aria-valuetext")).toContain("60 req/s");
    fireEvent.keyDown(plot, { key: "ArrowLeft" });
    expect(plot.getAttribute("aria-valuetext")).toContain("30 req/s");
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    fireEvent.keyDown(plot, { key: "Enter" });
    expect(plot.getAttribute("aria-valuetext")).toContain("60 req/s");
    fireEvent.blur(plot);
    expect(document.querySelector(".chart-tip")).toBeNull();
  });
});
