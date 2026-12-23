import type { JsonSchema, Kind, ObjectDocument, PluginManifest, StoredObject } from "../api/types";
import type { Reference } from "../forms/FormContext";
import { REFERENCES } from "./kinds";

/** Objects that a field may refer to, by kind. */
export type Candidates = Partial<Record<Kind, StoredObject[]>>;

/** The kinds that the fields of a schema refer to. */
export function referencedKinds(schema: JsonSchema): Kind[] {
  return Object.keys(schema.properties ?? {}).flatMap((name) => REFERENCES[name] ?? []);
}

interface FormOptions {
  isNew: boolean;
  /** The plugin that is configured, if any. */
  manifest?: PluginManifest;
  /** Fields that the page around the form already decides. */
  hidden?: string[];
}

/**
 * Adapts the schema of a kind to the form: the name of an existing object never changes, the hash of a key
 * is computed by the control plane, and the settings of a plugin follow its own schema.
 */
export function formSchema(
  kind: Kind,
  schema: JsonSchema,
  { isNew, manifest, hidden = [] }: FormOptions,
): JsonSchema {
  const { name, ...properties } = { ...schema.properties };
  if (isNew && name) properties.name = name;
  if (kind === "keys") delete properties.sha256;
  if (kind === "plugins") {
    delete properties.plugin;
    for (const scope of ["service", "route", "consumer"] as const) {
      if (manifest?.scopes && !manifest.scopes.includes(scope)) delete properties[scope];
    }
    if (manifest) properties.config = { ...manifest.schema, default: {} };
    if (Object.keys(manifest?.schema.properties ?? {}).length === 0) delete properties.config;
  }
  for (const field of hidden) delete properties[field];
  const { name: first, ...others } = properties;
  return { ...schema, properties: first ? { name: first, ...others } : others };
}

export function formReferences(schema: JsonSchema, candidates: Candidates): Record<string, Reference> {
  const references: Record<string, Reference> = {};
  for (const field of Object.keys(schema.properties ?? {})) {
    const kind = REFERENCES[field];
    if (kind) references[field] = { options: (candidates[kind] ?? []).map(({ name }) => name) };
  }
  return references;
}

/** A name for a new plugin, such as "orders-key-auth". */
export function suggestedName(plugin: string, { service, route, consumer }: ObjectDocument): string {
  return [route ?? service, consumer, plugin].filter(Boolean).join("-");
}
