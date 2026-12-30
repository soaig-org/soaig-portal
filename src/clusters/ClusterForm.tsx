import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { Cluster } from "../api/types";
import { navigate } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { ListInput } from "../forms/ListInput";
import { useI18n } from "../i18n";
import { ErrorNotice } from "../ui/Feedback";
import { TextField } from "../ui/TextField";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { TypeBadge } from "../workspaces/WorkspaceType";

export function ClusterForm({ cluster }: { cluster?: Cluster }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const accountsId = useId();
  const [name, setName] = useState("");
  const [workspaces, setWorkspaces] = useState(cluster?.workspaces ?? []);
  const [accounts, setAccounts] = useState(cluster?.service_accounts ?? []);

  const { onSubmit, onChange, error, busy } = useSubmit(async () => {
    const saved = cluster?.name ?? name;
    // Saving replaces: a new cluster must not take the place of another one.
    if (!cluster && (await api.clusters()).some((other) => other.name === saved))
      throw new Error("This cluster already exists.");
    await api.saveCluster(saved, { workspaces, service_accounts: accounts });
    refresh();
    notify(t("{name} is saved. The gateways apply it within seconds.", { name: saved }));
    if (!cluster) navigate({ page: "cluster", name: saved }, { replace: true });
  });

  return (
    <form className="small-form" onSubmit={onSubmit} onChange={onChange}>
      {error && <ErrorNotice error={error} />}
      {!cluster && (
        <TextField
          label={t("Name")}
          help={t("The value of SOAIG_CLUSTER on its gateways.")}
          autoComplete="off"
          required
          value={name}
          onChange={setName}
        />
      )}
      <WorkspaceChoice chosen={workspaces} onChange={setWorkspaces} />
      <div className="field">
        <label htmlFor={accountsId}>{t("Kubernetes service accounts")}</label>
        <ListInput
          id={accountsId}
          aria-describedby={`${accountsId}-help`}
          value={accounts}
          onChange={(next = []) => setAccounts(next)}
        />
        <p id={`${accountsId}-help`} className="hint">
          {t(
            "Written namespace:name. Their pods join the cluster without a certificate, in the Kubernetes of the control plane.",
          )}
        </p>
      </div>
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Save")}
      </button>
    </form>
  );
}

interface WorkspaceChoiceProps {
  chosen: string[];
  onChange(workspaces: string[]): void;
}

function WorkspaceChoice({ chosen, onChange }: WorkspaceChoiceProps) {
  const { t } = useI18n();
  const { workspaces = [] } = useWorkspaces();
  const toggle = (name: string, isChosen: boolean) =>
    onChange(isChosen ? [...chosen, name] : chosen.filter((other) => other !== name));
  return (
    <fieldset className="field">
      <legend>{t("Workspaces")}</legend>
      <div className="choices">
        {workspaces.map(({ name, type }) => (
          <label key={name} className="check">
            <input
              type="checkbox"
              checked={chosen.includes(name)}
              onChange={(e) => toggle(name, e.target.checked)}
            />
            {name} <TypeBadge type={type} />
          </label>
        ))}
      </div>
      <p className="hint">{t("The gateways of the cluster receive these ones, and nothing else.")}</p>
    </fieldset>
  );
}
