import { fireEvent, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

const PATH = "w/default/+configuration";
const editor = async () => (await screen.findByLabelText("Declarative file")) as HTMLTextAreaElement;

it("exports the workspace, without the empty sections", async () => {
  const api = new FakeAdminApi();
  api.objects.upstreams = [];
  openPortal(PATH, api);
  const { value } = await editor();
  expect(value).toMatch(/^format: soaig\/v1\nworkspace: default\nservices:\n {2}- name: orders/);
  expect(value).not.toContain("upstreams:");
  expect(value).not.toContain("created_at");
});

it("reviews the changes before applying them", async () => {
  const { api, user } = openPortal(PATH);
  api.changes = [{ action: "delete", kind: "route", name: "orders" }];
  fireEvent.change(await editor(), { target: { value: "format: soaig/v1" } });
  await user.click(screen.getByRole("button", { name: "Review the changes" }));
  expect(await screen.findByText("route/orders")).toBeTruthy();
  expect(api.requests.at(-1)).toBe("PUT /v1/workspaces/default/config?dry_run=true");

  await user.click(screen.getByRole("button", { name: "Apply these changes" }));
  expect(await screen.findByText(/The configuration is applied/)).toBeTruthy();
  expect(api.requests).toContain("PUT /v1/workspaces/default/config");
});

it("asks for a new review when the workspace changed in between", async () => {
  const { api, user } = openPortal(PATH);
  api.changes = [{ action: "create", kind: "route", name: "mine" }];
  fireEvent.change(await editor(), { target: { value: "a" } });
  await user.click(screen.getByRole("button", { name: "Review the changes" }));
  await screen.findByText("route/mine");

  api.changes = [...api.changes, { action: "delete", kind: "route", name: "theirs" }];
  await user.click(screen.getByRole("button", { name: "Apply these changes" }));
  expect(await screen.findByText(/The workspace changed since your review/)).toBeTruthy();
  expect(screen.getByText("route/theirs")).toBeTruthy();
  expect(api.requests).not.toContain("PUT /v1/workspaces/default/config");
  await user.click(screen.getByRole("button", { name: "Apply these changes" }));
  expect(await screen.findByText(/The configuration is applied/)).toBeTruthy();
});

it("asks for a new review after an edit", async () => {
  const { api, user } = openPortal(PATH);
  api.changes = [{ action: "create", kind: "route", name: "a" }];
  fireEvent.change(await editor(), { target: { value: "a" } });
  await user.click(screen.getByRole("button", { name: "Review the changes" }));
  await screen.findByRole("button", { name: "Apply these changes" });
  fireEvent.change(await editor(), { target: { value: "b" } });
  expect(screen.queryByRole("button", { name: "Apply these changes" })).toBeNull();
});

it("says that nothing changes, and undoes the edits", async () => {
  const { user } = openPortal(PATH);
  const { value } = await editor();
  fireEvent.change(await editor(), { target: { value: `${value}\n` } });
  await user.click(screen.getByRole("button", { name: "Review the changes" }));
  expect(await screen.findByText("This file changes nothing.")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Undo my edits" }));
  expect((await editor()).value).toBe(value);
});

const DRY_RUN = "PUT /v1/workspaces/default/config?dry_run=true";
const REFUSED = "The configuration is not valid.";
const reviewButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Review the changes" });

it("shows what is not YAML at once, without the control plane", async () => {
  const { api } = openPortal(PATH);
  fireEvent.change(await editor(), { target: { value: "format: soaig/v1\nformat: b" } });
  expect(screen.getByText("Errors to fix: 1")).toBeTruthy();
  expect(screen.getByText("Map keys must be unique")).toBeTruthy();
  expect((await editor()).getAttribute("aria-invalid")).toBe("true");
  expect(reviewButton().disabled).toBe(true);
  expect(api.requests).not.toContain(DRY_RUN);
});

it("checks the file while it is edited, and leads to each error", async () => {
  const { api, user } = openPortal(PATH);
  const show = vi.spyOn(Element.prototype, "scrollIntoView");
  api.fail(DRY_RUN, 422, REFUSED, [{ path: "cats", message: "unknown section" }]);
  const value = "format: soaig/v1\ncats: []";
  fireEvent.change(await editor(), { target: { value } });
  expect(screen.getByText("Checking…")).toBeTruthy();
  expect(await screen.findByText("unknown section", {}, { timeout: 3000 })).toBeTruthy();
  expect(reviewButton().disabled).toBe(true);

  await user.click(screen.getByRole("button", { name: "Line 2" }));
  expect(document.activeElement).toBe(await editor());
  expect((await editor()).selectionStart).toBe(value.indexOf("cats"));
  expect(show).toHaveBeenCalled();

  fireEvent.change(await editor(), { target: { value: "format: soaig/v1" } });
  expect(screen.queryByText("unknown section")).toBeNull();
  expect(await screen.findByText("No error found.", {}, { timeout: 3000 })).toBeTruthy();
  expect(api.requests).not.toContain("PUT /v1/workspaces/default/config");
});

it("shows what to fix when the review comes before the check", async () => {
  const { api, user } = openPortal(PATH);
  api.fail(DRY_RUN, 422, REFUSED, [{ message: "no place" }]);
  fireEvent.change(await editor(), { target: { value: "format: soaig/v1" } });
  await user.click(reviewButton());
  expect(await screen.findByText("no place")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /^Line/ })).toBeNull();
});

it("says when the control plane cannot check", async () => {
  const { api, user } = openPortal(PATH);
  api.fail(DRY_RUN, 500, "Something failed.");
  fireEvent.change(await editor(), { target: { value: "format: soaig/v1" } });
  expect(await screen.findByText("Something failed.", {}, { timeout: 3000 })).toBeTruthy();
  await user.click(reviewButton());
  expect(await screen.findByText("This file changes nothing.")).toBeTruthy();
  expect(screen.queryByText("Something failed.")).toBeNull();
});
