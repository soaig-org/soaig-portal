import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { Workspace } from "../api/types";
import { useI18n } from "../i18n";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice } from "../ui/Feedback";
import { useSubmit } from "../ui/useSubmit";

interface HostsDialogProps {
  workspace: Workspace;
  onSaved(): void;
  onClose(): void;
}

/** Chooses what a workspace serves: all the incoming traffic, or some domains. */
export function HostsDialog({ workspace: { name, hosts }, onSaved, onClose }: HostsDialogProps) {
  const { t } = useI18n();
  const api = useApi();
  const id = useId();
  const [limited, setLimited] = useState(hosts !== null);
  const [text, setText] = useState(hosts?.join("\n") ?? "");

  const { onSubmit, error, busy } = useSubmit(async () => {
    await api.limitWorkspace(name, limited ? listOf(text) : null);
    onSaved();
  });
  const option = (value: boolean, label: string, help: string) => (
    <div>
      <label className="check">
        <input
          type="radio"
          name={id}
          aria-describedby={`${id}-${value}`}
          checked={limited === value}
          onChange={() => setLimited(value)}
        />
        {label}
      </label>
      <p id={`${id}-${value}`} className="hint">
        {help}
      </p>
    </div>
  );

  return (
    <Dialog title={t("Domains of {name}", { name })} onClose={onClose}>
      <form className="small-form" onSubmit={onSubmit}>
        {error && <ErrorNotice error={error} />}
        <fieldset className="field alternatives">
          <legend>{t("What this workspace serves")}</legend>
          {option(
            false,
            t("All the traffic"),
            t("A route without host answers on every domain, except those of other workspaces."),
          )}
          {option(
            true,
            t("Specific domains"),
            t("A route without host answers on all of these, and the other workspaces cannot use them."),
          )}
        </fieldset>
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
        <div className="actions">
          <button type="button" className="button" onClick={onClose}>
            {t("Cancel")}
          </button>
          <button type="submit" className="button primary" disabled={busy}>
            {t("Save")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

const listOf = (text: string) => [...new Set(text.split(/[\s,]+/).filter(Boolean))];
