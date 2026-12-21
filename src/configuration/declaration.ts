import { stringify } from "yaml";
import type { AdminApi } from "../api/client";
import { KINDS } from "../api/types";
import { documentOf } from "../objects/document";

/** The configuration of a workspace, as the declarative file that soaigctl applies. */
export async function exportWorkspace(api: AdminApi, workspace: string): Promise<string> {
  const lists = await Promise.all(KINDS.map((kind) => api.list(workspace, kind)));
  const sections = KINDS.flatMap((kind, i) => {
    const objects = lists[i] ?? [];
    return objects.length > 0 ? [[kind, objects.map(documentOf)] as const] : [];
  });
  return stringify({ format: "soaig/v1", workspace, ...Object.fromEntries(sections) });
}
