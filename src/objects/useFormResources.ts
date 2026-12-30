import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { JsonSchema, Kind, ObjectDocument, PluginManifest } from "../api/types";
import { type Resource, useResource } from "../api/useResource";
import { type Candidates, referencedKinds } from "./formSchema";
import { type Inherited, inheritedByRoute, inheritedByService } from "./inherited";

export interface FormResources {
  schema: JsonSchema;
  candidates: Candidates;
  /** The available plugins, only for the forms of plugins. */
  manifests: PluginManifest[];
  /** What applies to the fields that a service or a route leaves empty. */
  inheritedBy?(document: ObjectDocument): Inherited;
}

/** Loads what the form of a kind needs. */
export function useFormResources(workspace: string, kind: Kind): Resource<FormResources> {
  const api = useApi();
  const { administrator } = useAccount();

  const loadInherited = async ({ services = [] }: Candidates): Promise<FormResources["inheritedBy"]> => {
    if (kind === "routes") {
      const serviceSchema = await api.schema("services");
      return (route) => inheritedByRoute(route, services, serviceSchema);
    }
    if (kind === "services") {
      // Only administrators read the settings, and the form works without them.
      const settings = administrator ? await api.settings().catch(() => undefined) : undefined;
      return (service) => inheritedByService(service, settings);
    }
  };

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
    return { schema, manifests, candidates, inheritedBy: await loadInherited(candidates) };
  });
}
