import {
  type JsonSchema,
  type Kind,
  type ObjectDocument,
  OWN_PATHS,
  type PluginManifest,
  type StoredObject,
} from "../api/types";
import type { Reference } from "../forms/FormContext";
import { REFERENCES } from "./kinds";

/** Objects that a field may refer to, by kind. */
export type Candidates = Partial<Record<Kind, Pick<StoredObject, "name">[]>>;

/** What a route takes from its service when it does not tell it. */
const INHERITED = ["retries", "connect_timeout", "write_timeout", "read_timeout"];

/** Where a plugin runs: on paths of its own, or on the traffic of other objects. */
export type Placement = "paths" | "objects";

const PLACES: Record<Placement, string[]> = {
  paths: ["paths", "hosts"],
  objects: ["service", "route", "consumer"],
};

/** The kinds that the fields of a schema refer to. */
export function referencedKinds(schema: JsonSchema): Kind[] {
  return Object.keys(schema.properties ?? {}).flatMap((name) => REFERENCES[name] ?? []);
}

export const mayHavePaths = (manifest?: PluginManifest) => Boolean(manifest?.scopes?.includes(OWN_PATHS));

interface FormOptions {
  isNew: boolean;
  /** The plugin that is configured, if any. */
  manifest?: PluginManifest;
  placement?: Placement;
  /** Fields that the page around the form already decides. */
  hidden?: string[];
}

/**
 * Adapts the schema of a kind to the form: the name of an existing object never changes, the hash of a key
 * is computed by the control plane, and a plugin brings the schema of its settings and its usual priority.
 */
export function formSchema(
  kind: Kind,
  schema: JsonSchema,
  { isNew, manifest, placement = "objects", hidden = [] }: FormOptions,
): JsonSchema {
  const { name, ...properties } = { ...schema.properties };
  const required = [...(schema.required ?? [])];
  if (isNew && name) properties.name = name;
  if (kind === "keys") delete properties.sha256;
  if (kind === "plugins") {
    delete properties.plugin;
    for (const field of PLACES[placement === "paths" ? "objects" : "paths"]) delete properties[field];
    for (const scope of ["service", "route", "consumer"] as const) {
      if (manifest?.scopes && !manifest.scopes.includes(scope)) delete properties[scope];
    }
    if (placement === "paths") required.push("paths");
    if (properties.priority && manifest?.priority !== undefined)
      properties.priority = { ...properties.priority, default: manifest.priority };
    if (manifest) properties.config = { ...settingsOf(manifest.schema, placement), default: {} };
    if (Object.keys(manifest?.schema.properties ?? {}).length === 0) delete properties.config;
  }
  for (const field of hidden) delete properties[field];
  const { name: first, ...others } = properties;
  return { ...schema, required, properties: first ? { name: first, ...others } : others };
}

/** The settings of a plugin that exist where it runs. */
function settingsOf(schema: JsonSchema, placement: Placement): JsonSchema {
  const exists = ({ "x-soaig-scopes": scopes }: JsonSchema) =>
    !scopes || scopes.some((scope) => (scope === OWN_PATHS) === (placement === "paths"));
  const properties = Object.fromEntries(
    Object.entries(schema.properties ?? {}).filter(([, property]) => exists(property)),
  );
  return { ...schema, properties, required: schema.required?.filter((name) => name in properties) };
}

export function formReferences(schema: JsonSchema, candidates: Candidates): Record<string, Reference> {
  const references: Record<string, Reference> = {};
  for (const field of Object.keys(schema.properties ?? {})) {
    const kind = REFERENCES[field];
    if (kind) references[field] = { options: (candidates[kind] ?? []).map(({ name }) => name) };
  }
  return references;
}

/** What the settings of a plugin may name: the services that it knows, then those of the workspace. */
export function settingsReferences(
  { services = [] }: Candidates,
  manifest?: PluginManifest,
): Record<string, Reference> {
  const names = [...Object.keys(manifest?.services ?? {}), ...services.map(({ name }) => name)];
  return { service: { options: [...new Set(names)] } };
}

/** The values that a route takes from its service. Before one is chosen, those of a new service. */
export function inheritedValues(
  { service: chosen }: ObjectDocument,
  services: ObjectDocument[],
  serviceSchema: JsonSchema,
): Record<string, unknown> {
  const service = services.find(({ name }) => name === chosen);
  return Object.fromEntries(
    INHERITED.map((field) => [field, service?.[field] ?? serviceSchema.properties?.[field]?.default]),
  );
}

/** A name for a new plugin, such as "orders-key-auth". */
export function suggestedName(plugin: string, { service, route, consumer }: ObjectDocument): string {
  return [route ?? service, consumer, plugin].filter(Boolean).join("-");
}
