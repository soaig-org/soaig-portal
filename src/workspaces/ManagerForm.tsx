import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { Workspace } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { fullName } from "../users/profile";
import { SettingForm } from "./SettingForm";

interface ManagerFormProps {
  workspace: Workspace;
  onSaved(): void;
}

/** Chooses who manages a workspace, among the users. Only an administrator may list them. */
export function ManagerForm({ workspace, onSaved }: ManagerFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const id = useId();
  const { data: users, error } = useResource("users", () => api.users());
  const [manager, setManager] = useState(workspace.manager ?? "");
  const chosen = users?.find(({ name }) => name === manager);

  const save = async () => {
    await api.updateWorkspace(workspace.name, { manager: manager || null });
    onSaved();
  };

  if (error) return <ErrorNotice error={error} />;
  if (!users) return <Loading />;
  return (
    <SettingForm onSave={save}>
      <div className="field">
        <label htmlFor={id}>{t("Manager")}</label>
        <select
          id={id}
          aria-describedby={`${id}-help`}
          value={manager}
          onChange={(e) => setManager(e.target.value)}
        >
          <option value="">{t("Nobody")}</option>
          {users.map((user) => (
            <option key={user.name} value={user.name}>
              {fullName(user) ? `${fullName(user)} (${user.name})` : user.name}
            </option>
          ))}
        </select>
        <p id={`${id}-help`} className="hint">
          {t("Everyone who reads this workspace sees their name and their address. It gives them no right.")}
        </p>
      </div>
      {chosen && !chosen.email && (
        <p className="hint">{t("This user has no email address: nobody can write to them from here.")}</p>
      )}
    </SettingForm>
  );
}
