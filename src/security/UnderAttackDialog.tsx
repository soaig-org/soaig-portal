import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { PluginManifest, StoredObject } from "../api/types";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { documentOf } from "../objects/document";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice } from "../ui/Feedback";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";
import { DURATIONS, HOUR, limitsOf, modeOf, settingsOf, starting, UNDER_ATTACK } from "./underAttack";

interface UnderAttackDialogProps {
  workspace: string;
  manifest: PluginManifest;
  plugins: StoredObject[];
  onStarted(): void;
  onClose(): void;
}

/** Asks for how long, and what happens to the clients without a key. */
export function UnderAttackDialog({
  workspace,
  manifest,
  plugins,
  onStarted,
  onClose,
}: UnderAttackDialogProps) {
  const { t, number } = useI18n();
  const known = modeOf(plugins, workspace);
  const [duration, setDuration] = useState(HOUR);
  const [refuse, setRefuse] = useState(settingsOf(known).refuse ?? false);
  const start = useStart(workspace, onStarted);
  const { onSubmit, error, busy } = useSubmit(() => start(duration, refuse));
  const { requests, connections, total } = limitsOf(manifest, known);
  const id = useId();
  return (
    <Dialog title={t("Turn on the mode “under attack”?")} onClose={onClose}>
      <form className="fields" onSubmit={onSubmit}>
        <p>
          {t(
            "The clients with a valid key pass as usual. The others are limited at once, on every route of the workspace {workspace}.",
            { workspace },
          )}
        </p>
        <div className="field">
          <label htmlFor={`${id}-duration`}>{t("It stops by itself")}</label>
          <select
            id={`${id}-duration`}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
          >
            {DURATIONS.map((value) => (
              <option key={value} value={value}>
                {value < HOUR
                  ? t("In {count} minutes", { count: value / 60_000 })
                  : t(value === HOUR ? "In 1 hour" : "In {count} hours", { count: value / HOUR })}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${id}-others`}>{t("Clients without a key")}</label>
          <select
            id={`${id}-others`}
            aria-describedby={`${id}-help`}
            value={String(refuse)}
            onChange={(e) => setRefuse(e.target.value === "true")}
          >
            <option value="false">{t("Slow them down")}</option>
            <option value="true">{t("Refuse them all")}</option>
          </select>
          <p id={`${id}-help`} className="hint">
            {refuse
              ? t("Every request without a key gets a 503 answer.")
              : t(
                  "{requests} requests in 10 seconds and {connections} at the same time for each address, and {total} in a second for all of them together, on each gateway.",
                  {
                    requests: number(requests),
                    connections: number(connections),
                    total: number(total),
                  },
                )}
          </p>
        </div>
        {error && <ErrorNotice error={error} />}
        <div className="actions">
          <button type="button" className="button" onClick={onClose}>
            {t("Cancel")}
          </button>
          <button type="submit" className="button primary" aria-disabled={busy}>
            {t("Turn on")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function useStart(workspace: string, onStarted: () => void) {
  const api = useApi();
  const { t } = useI18n();
  const notify = useToast();
  const { refresh } = useFleet();

  return async (duration: number, refuse: boolean) => {
    // Read again: someone else may have just turned it on, or changed its settings.
    const known = modeOf(await api.list(workspace, "plugins"), workspace);
    const fields = starting(known, duration, refuse);
    if (known) await api.replace(workspace, "plugins", known.name, { ...documentOf(known), ...fields });
    else await api.create(workspace, "plugins", { name: UNDER_ATTACK, plugin: UNDER_ATTACK, ...fields });
    refresh();
    notify(t("The mode “under attack” is on. The gateways apply it within seconds."));
    onStarted();
  };
}
