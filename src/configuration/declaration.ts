import type { AdminApi } from "../api/client";
import { KINDS, type Kind, type ObjectDocument } from "../api/types";
import { documentOf, yamlOf } from "../objects/document";

/** Every object of a workspace, as its authors wrote them. */
export async function readObjects(
  api: AdminApi,
  workspace: string,
): Promise<{ kind: Kind; objects: ObjectDocument[] }[]> {
  return Promise.all(
    KINDS.map(async (kind) => ({ kind, objects: (await api.list(workspace, kind)).map(documentOf) })),
  );
}

/** The configuration of a workspace, as the declarative file that soaigctl applies. */
export async function exportWorkspace(api: AdminApi, workspace: string): Promise<string> {
  const sections = (await readObjects(api, workspace))
    .filter(({ objects }) => objects.length > 0)
    .map(({ kind, objects }) => [kind, objects] as const);
  return yamlOf({ format: "soaig/v1", workspace, ...Object.fromEntries(sections) });
}
