import { useApi } from "../api/session";
import type { JsonSchema, Kind, PluginManifest } from "../api/types";
import { type Resource, useResource } from "../api/useResource";
import { type Candidates, referencedKinds } from "./formSchema";

export interface FormResources {
  schema: JsonSchema;
  candidates: Candidates;
  /** The available plugins, only for the forms of plugins. */
  manifests: PluginManifest[];
}

/** Loads what the form of a kind needs. */
export function useFormResources(workspace: string, kind: Kind): Resource<FormResources> {
  const api = useApi();
  return useResource(`${workspace}/${kind}`, async () => {
    const [schema, manifests] = await Promise.all([
      api.schema(kind),
      kind === "plugins" ? api.pluginManifests() : [],
    ]);
    const entries = referencedKinds(schema).map(
      async (referenced) => [referenced, await api.list(workspace, referenced)] as const,
    );
    return { schema, manifests, candidates: Object.fromEntries(await Promise.all(entries)) };
  });
}
