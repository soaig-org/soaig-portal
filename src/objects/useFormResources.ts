import { useApi } from "../api/session";
import type { JsonSchema, Kind, ObjectDocument, PluginManifest } from "../api/types";
import { type Resource, useResource } from "../api/useResource";
import { type Candidates, inheritedValues, referencedKinds } from "./formSchema";

export interface FormResources {
  schema: JsonSchema;
  candidates: Candidates;
  /** The available plugins, only for the forms of plugins. */
  manifests: PluginManifest[];
  /** What applies to the fields that a route leaves empty. */
  inheritedBy?(route: ObjectDocument): Record<string, unknown>;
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
    const candidates: Candidates = Object.fromEntries(await Promise.all(entries));
    if (kind === "plugins") {
      // A quota may apply to the route that another plugin brings.
      const { routes } = await api.provided(workspace);
      candidates.routes = [...(candidates.routes ?? []), ...routes];
    }
    if (kind !== "routes") return { schema, manifests, candidates };
    const serviceSchema = await api.schema("services");
    const inheritedBy = (route: ObjectDocument) =>
      inheritedValues(route, candidates.services ?? [], serviceSchema);
    return { schema, manifests, candidates, inheritedBy };
  });
}
