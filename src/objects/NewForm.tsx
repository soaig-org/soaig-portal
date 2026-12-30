import { useState } from "react";
import { useApi } from "../api/session";
import type { Kind, ObjectDocument, StoredObject } from "../api/types";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { AboutPlugin } from "../plugins/AboutPlugin";
import { useGatewayPlugins } from "../plugins/GatewayPlugins";
import { scopeOf } from "../plugins/requestPath";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { useToast } from "../ui/Toast";
import { useWorkspacePlugins } from "../workspaces/WorkspacesProvider";
import {
  formReferences,
  formSchema,
  mayHavePaths,
  type Placement,
  settingsReferences,
  suggestedName,
} from "./formSchema";
import { ObjectForm } from "./ObjectForm";
import { PlacementField } from "./PlacementField";
import { PluginCatalog } from "./PluginCatalog";
import { useFormResources } from "./useFormResources";

interface NewFormProps {
  workspace: string;
  kind: Kind;
  /** Values of some fields, such as the service of a new route. */
  preset: Record<string, string>;
  /** Fields that the page around the form already decides. */
  hidden?: string[];
  onChoosePlugin(plugin: string): void;
  onCreated(object: StoredObject): void;
}

/** The form of a new object. The one of a plugin comes after the catalog. */
export function NewForm({ workspace, kind, preset, hidden, onChoosePlugin, onCreated }: NewFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const { data: resources, error } = useFormResources(workspace, kind);
  const allowed = useWorkspacePlugins(workspace);
  const { uploaded } = useGatewayPlugins();
  const [placement, setPlacement] = useState<Placement>("paths");

  const save = async (document: ObjectDocument) => {
    const object = await api.create(workspace, kind, document);
    refresh();
    notify(t("{name} is created. The gateways apply it within seconds.", { name: object.name }));
    onCreated(object);
  };

  if (error) return <ErrorNotice error={error} />;
  if (!resources) return <Loading />;

  const scope = scopeOf(preset);
  const manifests = resources.manifests.filter(
    ({ name, scopes }) =>
      (allowed?.includes(name) ?? true) &&
      (uploaded.get(name)?.workspaces?.includes(workspace) ?? true) &&
      (scope === "global" || (scopes?.includes(scope) ?? true)),
  );
  const manifest = manifests.find(({ name }) => name === preset.plugin);
  if (kind === "plugins" && !manifest)
    return (
      <>
        {allowed && (
          <p className="summary">
            {allowed.length > 0
              ? t("An administrator chose the plugins of this workspace.")
              : t("An administrator allows no plugin in this workspace.")}
          </p>
        )}
        <PluginCatalog manifests={manifests} onChoose={onChoosePlugin} />
      </>
    );

  const isPlaceable = scope === "global" && mayHavePaths(manifest);
  const place = isPlaceable ? placement : "objects";
  const schema = formSchema(kind, resources.schema, { isNew: true, manifest, placement: place, hidden });
  return (
    <>
      {manifest?.summary && <p className="summary">{t(manifest.summary)}</p>}
      {manifest && <AboutPlugin plugin={manifest} />}
      {isPlaceable && <PlacementField value={placement} onChange={setPlacement} />}
      <ObjectForm
        // The settings are not the same: they start again.
        key={place}
        workspace={workspace}
        kind={kind}
        schema={schema}
        references={formReferences(schema, resources.candidates)}
        entities={settingsReferences(resources.candidates, manifest)}
        inheritedBy={resources.inheritedBy}
        initial={manifest ? { name: suggestedName(manifest.name, preset), ...preset } : preset}
        submitLabel="Create"
        onSave={save}
      />
    </>
  );
}
