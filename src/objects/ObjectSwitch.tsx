import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import type { StoredObject } from "../api/types";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { useObjectChange } from "./useObjectChange";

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
  /** Whether it protects an API: turning it off is asked first. */
  isProtection?: boolean;
  /** Whether it can only be changed elsewhere. */
  readOnly?: boolean;
  onChange(): void;
}

/** Turns a service, a route or a plugin on or off, and keeps its settings. */
export function ObjectSwitch({ kind, object, isProtection = false, readOnly = false, onChange }: Props) {
  const { t } = useI18n();
  const change = useObjectChange(kind, onChange);
  const { mayEdit } = useAccount();
  const [busy, setBusy] = useState(false);
  const [isAsking, setIsAsking] = useState(false);

  const { workspace, name } = object;
  // Absent from what was saved before this field: it is on.
  const enabled = object.enabled !== false;
  const state = t(enabled ? "On" : "Off");

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    await change(
      object,
      { enabled: !enabled },
      enabled
        ? t(kind === "plugins" && object.paths ? OWN_PATHS_EFFECT : EFFECTS[kind], { name })
        : t("{name} is on. The gateways apply it within seconds.", { name }),
    );
    setBusy(false);
    setIsAsking(false);
  };

  return (
    <>
      <span className="switch">
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-busy={busy}
          disabled={readOnly || !mayEdit(workspace)}
          aria-label={t("Turn on {name}", { name })}
          onClick={isProtection && enabled ? () => setIsAsking(true) : toggle}
        />
        <span aria-hidden="true">{state}</span>
      </span>
      {isAsking && (
        <DeleteDialog
          name={name}
          title={t("Turn off {name}?", { name })}
          action={t("Turn off")}
          consequence={t("If it protects an API, that API becomes open.")}
          onDelete={toggle}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  );
}
