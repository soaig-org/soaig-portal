import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { Workspace } from "../api/types";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { LimitForm } from "./LimitForm";

interface HostsFormProps {
  workspace: Workspace;
  onSaved(): void;
}

/** Chooses what a workspace serves: all the incoming traffic, or some domains. */
export function HostsForm({ workspace: { name, hosts }, onSaved }: HostsFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const id = useId();
  const [limited, setLimited] = useState(hosts !== null);
  const [text, setText] = useState(hosts?.join("\n") ?? "");

  const save = async () => {
    await api.limitWorkspace(name, { hosts: limited ? listOf(text) : null });
    onSaved();
  };

  return (
    <LimitForm onSave={save}>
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
        <div className="field">
          <label htmlFor={`${id}-list`}>{t("Domains")}</label>
          <textarea
            id={`${id}-list`}
            aria-describedby={`${id}-help`}
            rows={4}
            spellCheck={false}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <p id={`${id}-help`} className="hint">
            {t(
              "One per line, such as example.com or *.example.com. Without any, the workspace cannot have a route.",
            )}
          </p>
        </div>
      )}
    </LimitForm>
  );
}

const listOf = (text: string) => [...new Set(text.split(/[\s,]+/).filter(Boolean))];
