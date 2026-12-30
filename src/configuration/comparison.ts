import type { ObjectDocument, WorkspaceSettings } from "../api/types";
import { type Difference, differences } from "../audit/differences";

/** Something with the same name in two workspaces, whose fields differ, or that one of them lacks. */
export interface Gap {
  name: string;
  /** Where it exists. */
  on: "both" | "left" | "right";
  /** Empty when only one workspace has it. */
  fields: Difference[];
}

/** What differs between the objects of one kind, by name. The order of the objects does not matter. */
export function compareObjects(left: ObjectDocument[], right: ObjectDocument[]): Gap[] {
  const [lefts, rights] = [byName(left), byName(right)];
  return [...new Set([...lefts.keys(), ...rights.keys()])].sort().flatMap((name): Gap[] => {
    const [one, other] = [lefts.get(name), rights.get(name)];
    if (!one) return [{ name, on: "right", fields: [] }];
    if (!other) return [{ name, on: "left", fields: [] }];
    const fields = differences(one, other);
    return fields.length > 0 ? [{ name, on: "both", fields }] : [];
  });
}

const byName = (objects: ObjectDocument[]) => new Map(objects.map((object) => [String(object.name), object]));

/** The settings that change what the gateways do, by the tab that holds them. */
const SETTINGS = {
  domains: ["hosts"],
  certificates: ["automatic_certificates", "client_authorities", "client_revocations"],
  "allowed-plugins": ["plugins"],
} as const satisfies Record<string, (keyof WorkspaceSettings)[]>;

export type SettingsTab = keyof typeof SETTINGS;

export function compareSettings(left: WorkspaceSettings, right: WorkspaceSettings) {
  return (Object.keys(SETTINGS) as SettingsTab[])
    .map((tab) => ({ tab, fields: differences(settingsOf(left, tab), settingsOf(right, tab)) }))
    .filter(({ fields }) => fields.length > 0);
}

/** Without those that are null: nobody set them. */
function settingsOf(workspace: WorkspaceSettings, tab: SettingsTab): ObjectDocument {
  const fields = SETTINGS[tab].map((name) => [name, workspace[name]]);
  return Object.fromEntries(fields.filter(([, value]) => value !== null));
}
