import { screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { Setting } from "../api/types";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

const setting = (name: string, fields: Partial<Setting> = {}): Setting => ({
  name,
  changed: false,
  hidden: false,
  ...fields,
});

function withSettings() {
  const api = new FakeAdminApi();
  api.settings = {
    control_plane: [
      setting("SOAIG_ADMIN_TOKEN", {
        changed: true,
        hidden: true,
        description: "Administrator token. Without a value, only users come in.",
      }),
      setting("SOAIG_SMTP_PASSWORD", { hidden: true }),
      setting("SOAIG_PORTAL", { value: "on", default: "on" }),
    ],
    gateways: [
      {
        name: "eu-1",
        cluster: "payments",
        settings: [setting("SOAIG_WORKERS", { value: "4", default: "auto", changed: true })],
      },
      { name: "older", settings: null },
    ],
  };
  return api;
}

const row = async (name: string) =>
  within((await screen.findByRole("rowheader", { name: new RegExp(name) })).closest("tr") as HTMLElement);

it("shows the active settings of the control plane, without the secrets", async () => {
  const { user } = openPortal("", withSettings());
  await user.click(await screen.findByRole("link", { name: "System settings" }));
  const token = await row("SOAIG_ADMIN_TOKEN");
  expect(screen.getByRole("region", { name: "System settings" }).tabIndex).toBe(0);
  expect(token.getByText("Administrator token. Without a value, only users come in.")).toBeTruthy();
  expect(token.getByText("Set, hidden")).toBeTruthy();
  expect((await row("SOAIG_SMTP_PASSWORD")).getByText("Not set")).toBeTruthy();
  expect((await row("SOAIG_PORTAL")).getAllByText("on")).toHaveLength(2);

  await user.click(screen.getByRole("checkbox", { name: "Only what differs from the default values" }));
  expect(screen.getAllByRole("rowheader")).toHaveLength(1);
});

it("shows those of a gateway", async () => {
  const { user } = openPortal("settings", withSettings());
  const program = await screen.findByRole("combobox", { name: "Settings of" });
  await user.selectOptions(program, "eu-1");
  expect((await row("SOAIG_WORKERS")).getByText("Changed")).toBeTruthy();
  expect(location.search).toBe("?gateway=eu-1");
  await user.selectOptions(program, "older");
  expect(screen.getByText(/older version, which does not tell its settings/)).toBeTruthy();
  await user.selectOptions(program, "Control plane");
  expect(await row("SOAIG_PORTAL")).toBeTruthy();
});

it("says when the gateway is gone", async () => {
  openPortal("settings?gateway=gone", withSettings());
  expect(await screen.findByText("No gateway has the name gone.")).toBeTruthy();
});

it("copies every setting as JSON", async () => {
  const { user } = openPortal("settings", withSettings());
  await screen.findByText("0.4.0");
  await user.click(await screen.findByRole("button", { name: "Copy as JSON" }));
  expect(await screen.findByText("Copied")).toBeTruthy();
  expect(JSON.parse(await navigator.clipboard.readText())).toEqual({
    control_plane: {
      version: "0.4.0",
      settings: { SOAIG_ADMIN_TOKEN: "(hidden)", SOAIG_SMTP_PASSWORD: null, SOAIG_PORTAL: "on" },
    },
    gateways: [
      { name: "eu-1", cluster: "payments", settings: { SOAIG_WORKERS: "4" } },
      { name: "older", settings: null },
    ],
  });
});

it("shows the JSON when the browser refuses the clipboard", async () => {
  const { user } = openPortal("settings", withSettings());
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
  await user.click(await screen.findByRole("button", { name: "Copy as JSON" }));
  const dialog = await screen.findByRole("dialog", { name: "Select the text to copy it" });
  expect(within(dialog).getByText(/"SOAIG_WORKERS": "4"/)).toBeTruthy();
  await user.click(within(dialog).getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("says what failed", async () => {
  const api = withSettings();
  api.fail("GET /v1/settings", 500, "The database is lost.");
  openPortal("settings", api);
  expect(await screen.findByText(/The database is lost/)).toBeTruthy();
});
