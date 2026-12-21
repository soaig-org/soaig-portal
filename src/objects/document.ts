import { stringify } from "yaml";
import { objectPath } from "../api/client";
import type { Kind, ObjectDocument, StoredObject } from "../api/types";

/** The part of an object that its author controls. */
export function documentOf(object: StoredObject): ObjectDocument {
  const { id, workspace, created_at, updated_at, name, ...document } = object;
  // The database sorts the fields: the name is easier to find first.
  return { name, ...document };
}

/** The object as an entry of a declarative file. */
export function toYaml(kind: Kind, document: ObjectDocument): string {
  return stringify({ [kind]: [document] });
}

/** The call to the Admin API that saves the object. */
export function toCurl(workspace: string, kind: Kind, document: ObjectDocument): string {
  const url = `$SOAIG_ADMIN_URL${objectPath(workspace, kind, String(document.name ?? "NAME"))}`;
  const body = JSON.stringify(document, null, 2).replaceAll("'", `'\\''`);
  return `curl -X PUT "${url}" \\\n  -H "Authorization: Bearer $SOAIG_ADMIN_TOKEN" \\\n  -d '${body}'\n`;
}
