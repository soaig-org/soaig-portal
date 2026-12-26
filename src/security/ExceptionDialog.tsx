import { useState } from "react";
import { useApi } from "../api/session";
import type { StoredObject } from "../api/types";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { documentOf } from "../objects/document";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice } from "../ui/Feedback";
import { TextField } from "../ui/TextField";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";
import { exceptionsOf, isIgnored, type RuleException } from "./security";

/** A rule that takes harmless requests for attacks, and the plugin that applies it. */
export interface FalsePositive {
  plugin: StoredObject;
  id: number;
  message?: string;
  /** Empty for the whole request. */
  field: string;
}

interface ExceptionDialogProps {
  target: FalsePositive;
  onSaved(): void;
  onClose(): void;
}

/** Tells the plugin to ignore a rule, after a false positive. */
export function ExceptionDialog({ target, onSaved, onClose }: ExceptionDialogProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const { plugin, id, message } = target;
  const [field, setField] = useState(target.field);

  const { onSubmit, error, busy } = useSubmit(async () => {
    const exception: RuleException = field.trim() ? { rule: id, field: field.trim() } : { rule: id };
    // Read again: the page may be older than the settings that someone else just saved.
    const current = await api.get(plugin.workspace, "plugins", plugin.name);
    const exceptions = exceptionsOf(current);
    if (!isIgnored(exceptions, { id, field: exception.field })) {
      const config = { ...(current.config as object), exceptions: [...exceptions, exception] };
      await api.replace(plugin.workspace, "plugins", plugin.name, { ...documentOf(current), config });
      refresh();
    }
    notify(t("The rule {id} is ignored. The gateways apply it within seconds.", { id }));
    onSaved();
  });

  return (
    <Dialog title={t("Ignore the rule {id}?", { id })} onClose={onClose}>
      <form className="exception" onSubmit={onSubmit}>
        <p>{message}</p>
        <TextField
          label={t("Field")}
          help={t(
            "The rule is only ignored in this field. A * stands for any text. Leave it empty to ignore the rule in the whole request.",
          )}
          value={field}
          onChange={setField}
        />
        <p className="hint">
          {t(
            "{name} will not look for this attack there any more, on every route that it protects. Only do it for requests that you know.",
            { name: plugin.name },
          )}
        </p>
        {error && <ErrorNotice error={error} />}
        <div className="actions">
          <button type="button" className="button" onClick={onClose}>
            {t("Cancel")}
          </button>
          <button type="submit" className="button primary" aria-disabled={busy}>
            {t("Add the exception")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
