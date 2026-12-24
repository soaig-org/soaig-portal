import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import type { Findings, ObjectDocument, StoredObject } from "../api/types";
import { useI18n } from "../i18n";
import { useObjectChange } from "../objects/useObjectChange";
import { Notice } from "../ui/Feedback";
import { countOf, inWorkspace } from "./security";
import { HOUR, settingsOf } from "./underAttack";

interface UnderAttackNoticeProps {
  /** A plugin under-attack that is active. */
  plugin: StoredObject;
  findings?: Findings;
  onChange(): void;
}

/** Says that the clients without a key are limited, until when, and how to stop. */
export function UnderAttackNotice({ plugin, findings, onChange }: UnderAttackNoticeProps) {
  const { t, number, date } = useI18n();
  const { mayEdit } = useAccount();
  const change = useObjectChange("plugins", onChange);
  const [busy, setBusy] = useState(false);
  const { workspace, config } = plugin;
  const { ends_at } = settingsOf(plugin);
  const refused = findings ? countOf(inWorkspace(findings, workspace), "under_attack") : 0;

  const apply = async (fields: ObjectDocument, done: string) => {
    if (busy) return;
    setBusy(true);
    await change(plugin, fields, done);
    setBusy(false);
  };
  const stop = () =>
    apply({ enabled: false }, t("The mode “under attack” is off. Everybody passes again within seconds."));
  const extend = (end: string) => {
    const later = new Date(Date.parse(end) + HOUR).toISOString();
    return apply(
      { config: { ...(config as object), ends_at: later } },
      t("The mode “under attack” stops at {date}.", { date: date(later) }),
    );
  };

  return (
    <Notice
      tone="critical"
      title={t("The mode “under attack” is on in {place}", {
        place: [workspace, plugin.service ?? plugin.route].filter(Boolean).join("/"),
      })}
    >
      <p>
        {ends_at
          ? t("It stops by itself: {date}.", { date: date(ends_at) })
          : t("It stays until somebody stops it.")}{" "}
        {t("Requests without a key refused in 24 hours: {count}.", { count: number(refused) })}
      </p>
      {mayEdit(workspace) && (
        <div className="actions">
          {ends_at && (
            <button type="button" className="button" aria-disabled={busy} onClick={() => extend(ends_at)}>
              {t("One hour more")}
            </button>
          )}
          <button type="button" className="button primary" aria-disabled={busy} onClick={stop}>
            {t("Stop")}
          </button>
        </div>
      )}
    </Notice>
  );
}
