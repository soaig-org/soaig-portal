import { useState } from "react";
import { useApi } from "../api/session";
import type { Workspace, WorkspaceType } from "../api/types";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { SettingForm } from "./SettingForm";
import { typeLabel } from "./WorkspaceType";

interface TypeFormProps {
  workspace: Workspace;
  onSaved(): void;
}

/** Says whether a workspace serves production. */
export function TypeForm({ workspace, onSaved }: TypeFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const [type, setType] = useState<WorkspaceType | "">(workspace.type ?? "");

  const save = async () => {
    await api.updateWorkspace(workspace.name, { type: type || null });
    onSaved();
  };

  return (
    <SettingForm onSave={save}>
      <Alternatives<WorkspaceType | "">
        legend={t("Type of this workspace")}
        value={type}
        onChange={setType}
        options={[
          {
            value: "production",
            label: typeLabel(t, "production"),
            help: t("Its APIs serve real users and real data."),
          },
          {
            value: "non-production",
            label: typeLabel(t, "non-production"),
            help: t("For development and tests."),
          },
          { value: "", label: t("Without a type"), help: t("Nobody said it yet.") },
        ]}
      />
      <p className="hint">{t("It is a label: it changes neither the traffic nor the rights.")}</p>
    </SettingForm>
  );
}
