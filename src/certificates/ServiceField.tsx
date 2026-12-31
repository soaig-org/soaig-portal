import { useId } from "react";
import type { StoredObject } from "../api/types";
import { useI18n } from "../i18n";

interface ServiceFieldProps {
  services: StoredObject[];
  value: string;
  onChange(name: string): void;
}

/** The service whose server needs a certificate. */
export function ServiceField({ services, value, onChange }: ServiceFieldProps) {
  const { t } = useI18n();
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{t("Service")}</label>
      <select
        id={id}
        value={value}
        aria-describedby={`${id}-help`}
        onChange={(e) => onChange(e.target.value)}
      >
        {services.map(({ name }) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      <p id={`${id}-help`} className="hint">
        {t("The certificate is for its host: {host}", {
          host: String(services.find(({ name }) => name === value)?.host),
        })}
      </p>
    </div>
  );
}
