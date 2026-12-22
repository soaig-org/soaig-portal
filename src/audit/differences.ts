import type { ObjectDocument } from "../api/types";

export interface Difference {
  /** Dotted path of the field, such as `config.limits.0.window`. */
  path: string;
  /** Absent when the field did not exist. */
  before?: string;
  after?: string;
}

/** The fields that differ between two states of an object. A state is absent before its creation. */
export function differences(before: ObjectDocument = {}, after: ObjectDocument = {}): Difference[] {
  const old = new Map(fieldsOf(before));
  const current = new Map(fieldsOf(after));
  const paths = new Set([...old.keys(), ...current.keys()]);
  return [...paths]
    .map((path) => ({ path, before: old.get(path), after: current.get(path) }))
    .filter((field) => field.before !== field.after);
}

function fieldsOf(value: unknown, path = ""): [string, string][] {
  const isTree = typeof value === "object" && value !== null && Object.keys(value).length > 0;
  if (!isTree) return path ? [[path, typeof value === "string" ? value : JSON.stringify(value)]] : [];
  return Object.entries(value).flatMap(([name, child]) => fieldsOf(child, path ? `${path}.${name}` : name));
}
