import { useState } from "react";
import { useApi } from "../api/session";
import type { Workspace } from "../api/types";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { LinesField } from "../ui/LinesField";
import { listOf } from "../ui/listOf";
import { SettingForm } from "./SettingForm";

interface HostsFormProps {
  workspace: Workspace;
  onSaved(): void;
}

/** Chooses what a workspace serves: all the incoming traffic, or some domains. */
export function HostsForm({ workspace: { name, hosts }, onSaved }: HostsFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const [limited, setLimited] = useState(hosts !== null);
  const [text, setText] = useState(hosts?.join("\n") ?? "");

  const save = async () => {
    await api.updateWorkspace(name, { hosts: limited ? listOf(text) : null });
    onSaved();
  };

  return (
    <SettingForm onSave={save}>
      <Alternatives
        legend={t("What this workspace serves")}
        value={limited ? "some" : "all"}
        onChange={(value) => setLimited(value === "some")}
        options={[
          {
            value: "all",
            label: t("All the traffic"),
            help: t("A route without host answers on every domain, except those of other workspaces."),
          },
          {
            value: "some",
            label: t("Specific domains"),
            help: t(
              "A route without host answers on all of these, and the other workspaces cannot use them.",
            ),
          },
        ]}
      />
      {limited && (
        <LinesField
          label={t("Domains")}
          help={t(
            "One per line, such as example.com or *.example.com. Without any, the workspace cannot have a route.",
          )}
          value={text}
          onChange={setText}
        />
      )}
    </SettingForm>
  );
}
