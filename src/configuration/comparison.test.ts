import { expect, it } from "vitest";
import type { WorkspaceSettings } from "../api/types";
import { compareObjects, compareSettings } from "./comparison";

it("compares the objects by name, in any order", () => {
  const left = [{ name: "same", port: 80, host: "a" }, { name: "old" }, { name: "api", port: 80 }];
  const right = [{ name: "new" }, { name: "api", port: 81 }, { host: "a", port: 80, name: "same" }];
  expect(compareObjects(left, right)).toEqual([
    { name: "api", on: "both", fields: [{ path: "port", before: "80", after: "81" }] },
    { name: "new", on: "right", fields: [] },
    { name: "old", on: "left", fields: [] },
  ]);
});

const settings: WorkspaceSettings = {
  type: "production",
  hosts: null,
  plugins: null,
  manager: "alice",
  automatic_certificates: false,
  client_authorities: null,
  client_revocations: null,
};

it("compares the settings that reach the gateways, and not the labels", () => {
  expect(compareSettings(settings, { ...settings, type: null, manager: null })).toEqual([]);
  expect(compareSettings(settings, { ...settings, hosts: ["a.org"], automatic_certificates: true })).toEqual([
    { tab: "domains", fields: [{ path: "hosts.0", before: undefined, after: "a.org" }] },
    { tab: "certificates", fields: [{ path: "automatic_certificates", before: "false", after: "true" }] },
  ]);
});
