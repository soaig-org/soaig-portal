import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { StoredObject } from "../api/types";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { useToast } from "../ui/Toast";
import { documentOf } from "./document";

/** Turns a plugin on or off, and keeps its settings. */
export function PluginSwitch({ plugin, onChange }: { plugin: StoredObject; onChange(): void }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const { mayEdit } = useAccount();
  const [busy, setBusy] = useState(false);

  const { workspace, name, enabled } = plugin;
  const state = t(enabled ? "On" : "Off");
  if (!mayEdit(workspace)) return state;

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      // Read again: the list may be older than the settings that someone else just saved.
      const current = await api.get(workspace, "plugins", name);
      await api.replace(workspace, "plugins", name, { ...documentOf(current), enabled: !enabled });
      refresh();
      onChange();
      notify(
        enabled
          ? t("{name} is off. If it protects an API, that API is now open.", { name })
          : t("{name} is on. The gateways apply it within seconds.", { name }),
      );
    } catch (error) {
      notify(t((error as Error).message));
    }
    setBusy(false);
  };

  return (
    <span className="switch">
      <button
        type="button"
        role="switch"
        aria-checked={Boolean(enabled)}
        aria-busy={busy}
        aria-label={t("Turn on {name}", { name })}
        onClick={toggle}
      />
      <span aria-hidden="true">{state}</span>
    </span>
  );
}
