import { useState } from "react";
import { useApi } from "../api/session";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { Notice } from "../ui/Feedback";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { acceptanceOf } from "./acceptance";

interface SharingFieldsProps {
  /** The workspaces that may use the plugin. Null for all of them. */
  value: string[] | null;
  onChange(workspaces: string[] | null): void;
}

/** Chooses who may use a plugin that nobody certified, and tells which gateways will run it. */
export function SharingFields({ value, onChange }: SharingFieldsProps) {
  const { t } = useI18n();
  const { workspaces = [] } = useWorkspaces();
  // Kept while "all" is chosen, for those who change their mind.
  const [chosen, setChosen] = useState(value ?? []);

  const toggle = (name: string, isChosen: boolean) => {
    const next = isChosen ? [...chosen, name] : chosen.filter((other) => other !== name);
    setChosen(next);
    onChange(next);
  };

  return (
    <>
      <Alternatives<"some" | "all">
        legend={t("Who may use it")}
        value={value ? "some" : "all"}
        onChange={(scope) => onChange(scope === "some" ? chosen : null)}
        options={[
          {
            value: "some",
            label: t("Some workspaces, to try it"),
            help: t("The others do not see it."),
          },
          {
            value: "all",
            label: t("All the workspaces"),
            help: t("Their editors see it among their plugins, with the warning."),
          },
        ]}
      />
      {value && (
        <fieldset className="field">
          <legend>{t("Workspaces")}</legend>
          <div className="choices workspace-choices">
            {workspaces.map(({ name }) => (
              <label key={name} className="check">
                <input
                  type="checkbox"
                  checked={chosen.includes(name)}
                  onChange={(e) => toggle(name, e.target.checked)}
                />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <GatewaysHint workspaces={value} />
    </>
  );
}

function GatewaysHint({ workspaces }: { workspaces: string[] | null }) {
  const { t } = useI18n();
  const api = useApi();
  const { data: settings } = useResource("settings", () => api.settings());
  const { data: clusters } = useResource("clusters", () => api.clusters());
  if (!settings || !clusters || workspaces?.length === 0) return null;
  const { accepting, refusing, setting } = acceptanceOf(settings, clusters, workspaces);
  if (refusing.length > 0)
    return (
      <Notice
        tone="warning"
        title={t("These gateways refuse the plugins that nobody certified: {names}", {
          names: refusing.join(", "),
        })}
      >
        <p>
          {t(
            "They would keep their previous configuration as long as a route uses this plugin. To accept it, start them with this setting:",
          )}{" "}
          <code>{setting}</code>
        </p>
      </Notice>
    );
  return (
    <p className="hint">
      {accepting.length > 0
        ? t("These gateways accept it: {names}", { names: accepting.join(", ") })
        : t("No gateway serves these workspaces yet.")}
    </p>
  );
}
