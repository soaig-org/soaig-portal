import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { openPortal } from "../testing/openPortal";

const question = () => screen.findByRole("dialog", { name: "Leave without saving?" });
const noQuestion = () => expect(screen.queryByRole("dialog")).toBeNull();

/** Opens a service from the list, and changes its host. */
async function changeService() {
  const portal = openPortal("w/default/services");
  await portal.user.click(await screen.findByRole("link", { name: "orders" }));
  await portal.user.type(await screen.findByLabelText("Host"), "x");
  return portal;
}

const host = () => screen.getByLabelText<HTMLInputElement>("Host").value;

describe("changes that are not saved", () => {
  it("stay when the person keeps editing", async () => {
    const { user } = await changeService();
    await user.click(screen.getByRole("link", { name: "Clusters" }));
    await user.click(within(await question()).getByRole("button", { name: "Keep editing" }));
    noQuestion();
    expect(host()).toBe("orders.internalx");
    expect(location.pathname).toBe("/portal/w/default/services/orders");
  });

  it("are lost once the person accepts it", async () => {
    const { user } = await changeService();
    await user.click(screen.getByRole("link", { name: "Fleet" }));
    await user.click(within(await question()).getByRole("button", { name: "Leave without saving" }));
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
    noQuestion();
    await user.click(screen.getByRole("link", { name: "Clusters" }));
    expect(await screen.findByRole("heading", { name: "Clusters" })).toBeTruthy();
  });

  it("are kept from the back button of the browser too", async () => {
    const { user } = await changeService();
    act(() => history.back());
    const dialog = await question();
    expect(location.pathname).toBe("/portal/w/default/services/orders");
    expect(host()).toBe("orders.internalx");
    await user.click(within(dialog).getByRole("button", { name: "Leave without saving" }));
    expect(await screen.findByRole("heading", { name: "Services" })).toBeTruthy();
    expect(location.pathname).toBe("/portal/w/default/services");
  });

  it("do not matter once they are saved", async () => {
    const { user } = await changeService();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText(/orders is saved/);
    await user.click(screen.getByRole("link", { name: "Fleet" }));
    expect(await screen.findByRole("heading", { name: "Fleet" })).toBeTruthy();
  });

  it("are asked about in the form of a plugin, when its tab goes back to the list", async () => {
    const { user } = openPortal("w/default/routes/orders?tab=plugins&plugin=orders-quota");
    await user.type(await screen.findByLabelText(/^Priority/), "5");
    await user.click(screen.getByRole("link", { name: "All the plugins" }));
    expect(await question()).toBeTruthy();
  });

  it("are asked about in the forms of the administration", async () => {
    const { user } = openPortal("users/+new");
    await user.type(await screen.findByLabelText("Username"), "bob");
    await user.click(screen.getByRole("link", { name: "Fleet" }));
    expect(await question()).toBeTruthy();
  });
});

it("does not ask when nothing changed", async () => {
  const { user } = openPortal("w/default/services");
  await user.click(await screen.findByRole("link", { name: "orders" }));
  await screen.findByLabelText("Host");
  act(() => history.back());
  await waitFor(() => expect(screen.getByRole("heading", { name: "Services" })).toBeTruthy());
  noQuestion();
});
