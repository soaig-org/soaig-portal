import { useState } from "react";
import { useApi } from "../api/session";
import type { Kind, ObjectDocument, StoredObject } from "../api/types";
import { navigate } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { PluginLogo } from "../ui/PluginLogo";
import { SecretDialog } from "../ui/SecretDialog";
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
import { KIND_DESCRIPTIONS } from "./kinds";
import { ObjectForm } from "./ObjectForm";
import { PlacementField } from "./PlacementField";
import { PluginCatalog } from "./PluginCatalog";
import { useFormResources } from "./useFormResources";

interface NewPageProps {
  workspace: string;
  kind: Kind;
  preset?: Record<string, string>;
}

export function NewPage({ workspace, kind, preset = {} }: NewPageProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const { data: resources, error } = useFormResources(workspace, kind);
  const [plugin, setPlugin] = useState(preset.plugin);
  const isPlaced = Boolean(preset.service ?? preset.route ?? preset.consumer);
  const [placement, setPlacement] = useState<Placement>(isPlaced ? "objects" : "paths");
  const [created, setCreated] = useState<StoredObject>();

  const { title, create } = KIND_DESCRIPTIONS[kind];
  const allowed = useWorkspacePlugins(workspace);
  const manifests = resources?.manifests.filter(({ name }) => allowed?.includes(name) ?? true) ?? [];
  const manifest = manifests.find(({ name }) => name === plugin);
  const mustChoosePlugin = kind === "plugins" && !manifest;

  const open = ({ name }: StoredObject) =>
    navigate({ page: "edit", workspace, kind, name }, { replace: true });
  const save = async (document: ObjectDocument) => {
    const object = await api.create(workspace, kind, document);
    refresh();
    notify(t("{name} is created. The gateways apply it within seconds.", { name: object.name }));
    if (object.key) setCreated(object);
    else open(object);
  };

  const renderForm = () => {
    if (!resources) return null;
    const place = mayHavePaths(manifest) ? placement : "objects";
    const schema = formSchema(kind, resources.schema, true, manifest, place);
    const initial = manifest
      ? { name: suggestedName(manifest.name, preset), ...preset, plugin: manifest.name }
      : preset;
    return (
      <ObjectForm
        // The settings are not the same: they start again.
        key={place}
        workspace={workspace}
        kind={kind}
        schema={schema}
        references={formReferences(schema, resources.candidates)}
        entities={settingsReferences(resources.candidates, manifest)}
        initial={initial}
        submitLabel="Create"
        onSave={save}
      />
    );
  };

  return (
    <>
      <PageHeader
        title={manifest ? manifest.name : t(create)}
        parent={{ label: t(title), to: { page: "list", workspace, kind } }}
        logo={manifest && <PluginLogo plugin={manifest.name} />}
      />
      {error && <ErrorNotice error={error} />}
      {!resources && !error && <Loading />}
      {manifest?.summary && <p className="summary">{t(manifest.summary)}</p>}
      {resources && mustChoosePlugin && (
        <>
          {allowed && (
            <p className="summary">
              {allowed.length > 0
                ? t("An administrator chose the plugins of this workspace.")
                : t("An administrator allows no plugin in this workspace.")}
            </p>
          )}
          <PluginCatalog manifests={manifests} onChoose={setPlugin} />
        </>
      )}
      {mayHavePaths(manifest) && !isPlaced && <PlacementField value={placement} onChange={setPlacement} />}
      {resources && !mustChoosePlugin && renderForm()}
      {created && (
        <SecretDialog
          title={t("Copy this key now")}
          secret={String(created.key)}
          onClose={() => open(created)}
        />
      )}
    </>
  );
}
