import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { PublicService, StatusPage } from "../api/types";
import { useI18n } from "../i18n";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";

interface StatusPageFormProps {
  workspace: string;
  /** Undefined when none is published. */
  page?: StatusPage;
  /** Names of the services of the workspace. */
  services: string[];
  onSaved(): void;
}

const ZONES = ["UTC", ...Intl.supportedValuesOf("timeZone").filter((zone) => zone !== "UTC")];
const zoneOfTheBrowser = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Chooses what the page says. Nothing is public before the first save. */
export function StatusPageForm({ workspace, page, services, onSaved }: StatusPageFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const zoneId = useId();
  const [title, setTitle] = useState(page?.title ?? "");
  const [zone, setZone] = useState(page?.time_zone ?? zoneOfTheBrowser());
  // One that was deleted since would be refused.
  const [chosen, setChosen] = useState(() =>
    (page?.services ?? []).filter(({ service }) => services.includes(service)),
  );
  const { onSubmit, onChange, error, busy } = useSubmit(async () => {
    await api.saveStatusPage(workspace, { title, time_zone: zone, services: chosen });
    onSaved();
  });

  if (services.length === 0) return <Notice tone="neutral">{t("This workspace has no service yet.")}</Notice>;
  return (
    <form className="small-form" onSubmit={onSubmit} onChange={onChange}>
      {error && <ErrorNotice error={error} />}
      <TextField
        label={t("Title of the page")}
        help={t("The name that your users know.")}
        required
        maxLength={100}
        autoComplete="off"
        value={title}
        onChange={setTitle}
      />
      <PublicServices services={services} chosen={chosen} onChange={setChosen} />
      <div className="field">
        <label htmlFor={zoneId}>{t("Time zone")}</label>
        <select id={zoneId} value={zone} onChange={(e) => setZone(e.target.value)}>
          {!ZONES.includes(zone) && <option>{zone}</option>}
          {ZONES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <button type="submit" className="button primary" aria-disabled={busy} disabled={chosen.length === 0}>
        {page ? t("Save") : t("Publish")}
      </button>
    </form>
  );
}

interface PublicServicesProps {
  services: string[];
  chosen: PublicService[];
  onChange(chosen: PublicService[]): void;
}

/** The services to show, each with the name that the public reads. */
function PublicServices({ services, chosen, onChange }: PublicServicesProps) {
  const { t } = useI18n();
  const toggle = (service: string, isChosen: boolean) =>
    onChange(
      isChosen
        ? [...chosen, { service, name: service }]
        : chosen.filter((other) => other.service !== service),
    );
  const rename = (service: string, name: string) =>
    onChange(chosen.map((other) => (other.service === service ? { service, name } : other)));

  return (
    <fieldset className="field public-services">
      <legend>{t("Services to show")}</legend>
      <p className="hint">{t("Give each one a name that your users understand.")}</p>
      {services.map((service) => {
        const shown = chosen.find((other) => other.service === service);
        return (
          <div key={service}>
            <label className="check">
              <input
                type="checkbox"
                checked={Boolean(shown)}
                onChange={(e) => toggle(service, e.target.checked)}
              />
              {service}
            </label>
            {shown && (
              <input
                aria-label={t("Public name of {name}", { name: service })}
                required
                maxLength={100}
                value={shown.name}
                onChange={(e) => rename(service, e.target.value)}
              />
            )}
          </div>
        );
      })}
    </fieldset>
  );
}
