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

/** Chooses the hosts that the routes of a workspace may name. */
export function HostsDialog({ workspace: { name, hosts }, onSaved, onClose }: HostsDialogProps) {
  const { t } = useI18n();
  const api = useApi();
  const listId = useId();
  const [limited, setLimited] = useState(hosts !== null);
  const [text, setText] = useState(hosts?.join("\n") ?? "");

  const { onSubmit, error, busy } = useSubmit(async () => {
    await api.limitWorkspace(name, limited ? listOf(text) : null);
    onSaved();
  });

  return (
    <Dialog title={t("Hosts of {name}", { name })} onClose={onClose}>
      <form className="small-form" onSubmit={onSubmit}>
        {error && <ErrorNotice error={error} />}
        <label className="check">
          <input type="checkbox" checked={limited} onChange={(e) => setLimited(e.target.checked)} />
          {t("Only serve some hosts")}
        </label>
        {limited && (
          <div className="field">
            <label htmlFor={listId}>{t("Hosts")}</label>
            <textarea
              id={listId}
              aria-describedby={`${listId}-help`}
              rows={4}
              spellCheck={false}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <p id={`${listId}-help`} className="hint">
              {t(
                "One per line, such as example.com or *.example.com. The other workspaces can no longer use them, unless they list them too. Without any, the workspace cannot have a route.",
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
