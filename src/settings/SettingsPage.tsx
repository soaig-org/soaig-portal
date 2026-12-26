import { useState } from "react";
import { useApi } from "../api/session";
import type { Settings } from "../api/types";
import { useResource } from "../api/useResource";
import { navigate } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { CopySettings } from "./CopySettings";
import { SettingsTable } from "./SettingsTable";
import { toJson } from "./settings";

/** What the control plane and the gateways read when they started. */
export function SettingsPage({ gateway }: { gateway?: string }) {
  const { t } = useI18n();
  const api = useApi();
  const { gateways: fleet } = useFleet();
  const { data: settings, error } = useResource("settings", () => api.settings());
  return (
    <>
      <PageHeader title={t("System settings")}>
        {settings && (
          <>
            <ProgramSelect names={settings.gateways.map(({ name }) => name)} value={gateway} />
            <CopySettings json={toJson(settings, fleet)} />
          </>
        )}
      </PageHeader>
      <p className="summary">
        {t(
          "The active settings of the control plane and of the gateways. They only change where each one is started. The secrets are never shown.",
        )}
      </p>
      {error && <ErrorNotice error={error} />}
      {!settings && !error && <Loading />}
      {settings && <Program settings={settings} gateway={gateway} />}
    </>
  );
}

function ProgramSelect({ names, value = "" }: { names: string[]; value?: string }) {
  const { t } = useI18n();
  return (
    <select
      aria-label={t("Settings of")}
      value={value}
      onChange={(e) => navigate({ page: "settings", gateway: e.target.value })}
    >
      <option value="">{t("Control plane")}</option>
      <optgroup label={t("Gateways")}>
        {/* The address may name one that is gone. */}
        {(value && !names.includes(value) ? [...names, value] : names).map((name) => (
          <option key={name}>{name}</option>
        ))}
      </optgroup>
    </select>
  );
}

function Program({ settings, gateway }: { settings: Settings; gateway?: string }) {
  const { t } = useI18n();
  const [onlyChanged, setOnlyChanged] = useState(false);
  const found = settings.gateways.find(({ name }) => name === gateway);
  if (gateway && !found)
    return <Notice tone="neutral">{t("No gateway has the name {name}.", { name: gateway })}</Notice>;

  const list = found ? found.settings : settings.control_plane;
  if (!list)
    return (
      <Notice tone="neutral">
        {t("This gateway runs an older version, which does not tell its settings.")}
      </Notice>
    );
  const shown = onlyChanged ? list.filter(({ changed }) => changed) : list;
  return (
    <div className="settings">
      <label className="check">
        <input type="checkbox" checked={onlyChanged} onChange={(e) => setOnlyChanged(e.target.checked)} />
        {t("Only what differs from the default values")}
      </label>
      <SettingsTable settings={shown} />
    </div>
  );
}
