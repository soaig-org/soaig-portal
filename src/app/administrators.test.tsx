import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { FakeAdminApi } from "../testing/fakeAdminApi";
import { openPortal } from "../testing/openPortal";

it.each([
  "users",
  "users/+new",
  "users/alice",
  "groups/+new",
  "clusters/+new",
  "alerts",
  "marketplace",
  "settings",
])("keeps %s for the administrators", async (path) => {
  const api = new FakeAdminApi();
  api.signInAs({ name: "alice", administrator: false, roles: { "*": "editor" } });
  openPortal(path, api);
  expect(await screen.findByRole("heading", { name: "Only an administrator may do this." })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Create|Save/ })).toBeNull();
  expect(api.requests).not.toContain("GET /v1/users");
});
