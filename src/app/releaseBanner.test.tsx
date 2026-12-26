import { cleanup, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

const releaseOf = (version: string) => ({ version, url: `https://github.com/releases/v${version}` });

function openWith(version?: string) {
  cleanup();
  const api = new FakeAdminApi();
  api.newerRelease = version ? releaseOf(version) : null;
  return openPortal("", api);
}

const banner = () => screen.queryByRole("complementary", { name: "New version" });

it("announces a newer release until the person closes it", async () => {
  const { user } = openWith("0.5.0");
  expect(await screen.findByText("Soaig 0.5.0 is available.")).toBeTruthy();
  const notes = screen.getByRole("link", { name: "Read the release notes" });
  expect(notes.getAttribute("href")).toBe("https://github.com/releases/v0.5.0");
  await user.click(screen.getByRole("button", { name: "Close" }));
  expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  expect(banner()).toBeNull();

  openWith("0.5.0");
  await screen.findAllByText("0.4.0");
  expect(banner()).toBeNull();

  openWith("0.6.0");
  expect(await screen.findByText("Soaig 0.6.0 is available.")).toBeTruthy();
});

it("says nothing when the control plane knows no newer release", async () => {
  openWith();
  await screen.findAllByText("0.4.0");
  expect(banner()).toBeNull();
});
