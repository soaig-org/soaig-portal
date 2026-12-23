import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { StoredObject } from "../api/types";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { useToast } from "../ui/Toast";
import { documentOf } from "./document";

/** The kinds that can be off, and what this changes for the traffic. */
const EFFECTS = {
  services: "{name} is off. The requests of its routes get a 503 answer.",
  routes: "{name} is off. Its requests get a 503 answer.",
  plugins: "{name} is off. If it protects an API, that API is now open.",
};

const OWN_PATHS_EFFECT = "{name} is off. The requests on its paths get a 503 answer.";

interface Props {
  kind: keyof typeof EFFECTS;
  object: StoredObject;
  onChange(): void;
}

/** Turns a service, a route or a plugin on or off, and keeps its settings. */
export function ObjectSwitch({ kind, object, onChange }: Props) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const { mayEdit } = useAccount();
  const [busy, setBusy] = useState(false);

  const { workspace, name } = object;
  // Absent from what was saved before this field: it is on.
  const enabled = object.enabled !== false;
  const state = t(enabled ? "On" : "Off");
  if (!mayEdit(workspace)) return state;

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      // Read again: the list may be older than the settings that someone else just saved.
      const current = await api.get(workspace, kind, name);
      await api.replace(workspace, kind, name, { ...documentOf(current), enabled: !enabled });
      refresh();
      onChange();
      notify(
        enabled
          ? t(kind === "plugins" && object.paths ? OWN_PATHS_EFFECT : EFFECTS[kind], { name })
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
        aria-checked={enabled}
        aria-busy={busy}
        aria-label={t("Turn on {name}", { name })}
        onClick={toggle}
      />
      <span aria-hidden="true">{state}</span>
    </span>
  );
}
