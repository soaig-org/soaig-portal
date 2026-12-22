import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useAccount } from "../account/AccountProvider";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { SessionProvider, useApi, useSession } from "./session";

it.each([
  ["useSession", useSession],
  ["useAccount", useAccount],
  ["useI18n", useI18n],
  ["useFleet", useFleet],
  ["useWorkspaces", useWorkspaces],
])("%s explains that its provider is missing", (name, useHook) => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const Component = () => <>{String(useHook())}</>;
  expect(() => render(<Component />)).toThrow(`${name} needs`);
});

it("useApi refuses to work without a session", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const Component = () => <>{String(useApi())}</>;
  const page = (
    <SessionProvider>
      <Component />
    </SessionProvider>
  );
  expect(() => render(page)).toThrow("useApi needs an open session");
});
