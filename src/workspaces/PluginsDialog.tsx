import { useState } from "react";
import { useApi } from "../api/session";
import type { PluginManifest, Workspace } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PluginLogo } from "../ui/PluginLogo";
import { useSubmit } from "../ui/useSubmit";

interface PluginsDialogProps {
  workspace: Workspace;
  onSaved(): void;
  onClose(): void;
}

/** Chooses the plugins that a workspace may use: all of them, or some. */
export function PluginsDialog({ workspace, onSaved, onClose }: PluginsDialogProps) {
  const { t } = useI18n();
  const api = useApi();
  const { name } = workspace;
  const { data, error } = useResource(`plugins of ${name}`, async () => {
    const [manifests, bindings] = await Promise.all([api.pluginManifests(), api.list(name, "plugins")]);
    return { manifests, used: new Set(bindings.map(({ plugin }) => String(plugin))) };
  });
  return (
    <Dialog title={t("Plugins of {name}", { name })} onClose={onClose}>
      {error && <ErrorNotice error={error} />}
      {!data && !error && <Loading />}
      {data && <PluginsForm workspace={workspace} {...data} onSaved={onSaved} onClose={onClose} />}
    </Dialog>
  );
}

interface PluginsFormProps extends PluginsDialogProps {
  manifests: PluginManifest[];
  /** The control plane refuses a list without them. */
  used: Set<string>;
}

function PluginsForm({ workspace, manifests, used, onSaved, onClose }: PluginsFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const [scope, setScope] = useState<"all" | "some">(workspace.plugins ? "some" : "all");
  const [chosen, setChosen] = useState(new Set([...(workspace.plugins ?? []), ...used]));

  const { onSubmit, error, busy } = useSubmit(async () => {
    const plugins = manifests.map(({ name }) => name).filter((name) => chosen.has(name));
    await api.limitWorkspace(workspace.name, { plugins: scope === "some" ? plugins : null });
    onSaved();
  });
  const toggle = (name: string, isChosen: boolean) =>
    setChosen(new Set(isChosen ? [...chosen, name] : [...chosen].filter((other) => other !== name)));

  return (
    <form className="small-form" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <Alternatives<"all" | "some">
        legend={t("What this workspace may use")}
        value={scope}
        onChange={setScope}
        options={[
          { value: "all", label: t("All the plugins"), help: t("Those of the next versions too.") },
          {
            value: "some",
            label: t("Chosen plugins"),
            help: t("The editors of the workspace cannot configure the others."),
          },
        ]}
      />
      {scope === "some" && (
        <fieldset className="field">
          <legend>{t("Plugins")}</legend>
          <div className="plugin-choices">
            {manifests.map(({ name }) => (
              <label key={name} className="check">
                <input
                  type="checkbox"
                  checked={chosen.has(name)}
                  disabled={used.has(name)}
                  onChange={(e) => toggle(name, e.target.checked)}
                />
                <PluginLogo plugin={name} />
                <span>
                  {name}
                  {used.has(name) && <small>{t("In use")}</small>}
                </span>
              </label>
            ))}
          </div>
          {used.size > 0 && (
            <p className="hint">{t("To remove a plugin in use, first delete it from the workspace.")}</p>
          )}
        </fieldset>
      )}
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t("Cancel")}
        </button>
        <button type="submit" className="button primary" disabled={busy}>
          {t("Save")}
        </button>
      </div>
    </form>
  );
}
