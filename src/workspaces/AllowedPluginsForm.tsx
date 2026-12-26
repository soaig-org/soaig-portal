import { useState } from "react";
import { useApi } from "../api/session";
import type { PluginManifest, Workspace } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PluginChoice } from "./PluginChoice";
import { SettingForm } from "./SettingForm";

interface AllowedPluginsFormProps {
  workspace: Workspace;
  onSaved(): void;
}

/** Chooses the plugins that a workspace may use: all of them, or some. */
export function AllowedPluginsForm({ workspace, onSaved }: AllowedPluginsFormProps) {
  const api = useApi();
  const { name } = workspace;
  const { data, error } = useResource(`plugins of ${name}`, async () => {
    const [manifests, bindings] = await Promise.all([api.pluginManifests(), api.list(name, "plugins")]);
    return { manifests, used: new Set(bindings.map(({ plugin }) => String(plugin))) };
  });
  return (
    <>
      {error && <ErrorNotice error={error} />}
      {!data && !error && <Loading />}
      {data && <PluginsForm workspace={workspace} {...data} onSaved={onSaved} />}
    </>
  );
}

interface PluginsFormProps extends AllowedPluginsFormProps {
  manifests: PluginManifest[];
  /** The control plane refuses a list without them. */
  used: Set<string>;
}

function PluginsForm({ workspace, manifests, used, onSaved }: PluginsFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const [plugins, setPlugins] = useState(workspace.plugins);

  const save = async () => {
    await api.updateWorkspace(workspace.name, { plugins });
    onSaved();
  };

  return (
    <SettingForm onSave={save}>
      <PluginChoice
        legend={t("What this workspace may use")}
        manifests={manifests}
        used={used}
        value={plugins}
        onChange={setPlugins}
      />
    </SettingForm>
  );
}
