import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { Workspace } from "../api/types";
import { useI18n } from "../i18n";
import { useToast } from "../ui/Toast";
import { SettingForm } from "../workspaces/SettingForm";

interface AutomaticFormProps {
  workspace: Workspace;
  /** Address of the one that signs. */
  authority: string;
  /** Whether the control plane can obtain one. */
  isReady: boolean;
  onSaved(): void;
}

/** Lets the control plane obtain the certificates, and renew them. */
export function AutomaticForm({ workspace, authority, isReady, onSaved }: AutomaticFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const id = useId();
  const [wanted, setWanted] = useState(workspace.automatic_certificates);
  const { name } = workspace;

  const save = async () => {
    await api.updateWorkspace(name, { automatic_certificates: wanted });
    onSaved();
    notify(t("The certificates of {name} are saved.", { name }));
  };
  return (
    <SettingForm onSave={save}>
      <div className="field">
        <label className="check">
          <input
            type="checkbox"
            aria-describedby={`${id}-help`}
            disabled={!isReady && !wanted}
            checked={wanted}
            onChange={(e) => setWanted(e.target.checked)}
          />
          {t("Obtain and renew them automatically")}
        </label>
        <p id={`${id}-help`} className="hint">
          {t(
            "For each domain without a certificate above, except those with a wildcard. The port 80 of each one must lead to the gateways. You accept the terms of {authority}, which publishes the names of these domains.",
            { authority: nameOf(authority) },
          )}
        </p>
      </div>
    </SettingForm>
  );
}

const nameOf = (authority: string) => {
  const { hostname } = new URL(authority);
  return hostname.endsWith(".letsencrypt.org") ? "Let’s Encrypt" : hostname;
};
