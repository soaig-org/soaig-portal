import { useState } from "react";
import { useApi } from "../api/session";
import type { Alerts, Severity } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { LinesField } from "../ui/LinesField";
import { listOf } from "../ui/listOf";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";

interface AlertsFormProps {
  /** Without it, the problems of every workspace and of the control plane. */
  workspace?: string;
}

/** Chooses who receives the problems by email, and which ones. */
export function AlertsForm({ workspace }: AlertsFormProps) {
  const api = useApi();
  const { data, error } = useResource(`alerts of ${workspace}`, () => api.alerts(workspace));
  return (
    <>
      {error && <ErrorNotice error={error} />}
      {!data && !error && <Loading />}
      {data && <Recipients key={workspace} workspace={workspace} alerts={data} />}
    </>
  );
}

function Recipients({ workspace, alerts }: AlertsFormProps & { alerts: Alerts }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const [addresses, setAddresses] = useState(alerts.addresses.join("\n"));
  const [severity, setSeverity] = useState(alerts.min_severity);
  const { onSubmit, onChange, error, busy } = useSubmit(async () => {
    await api.saveAlerts({ addresses: listOf(addresses), min_severity: severity }, workspace);
    notify(t("The alerts are saved."));
  });

  return (
    <form className="small-form" onSubmit={onSubmit} onChange={onChange}>
      {!alerts.enabled && (
        <Notice tone="warning" title={t("No email leaves for now.")}>
          {t("Set SOAIG_SMTP_SERVER on the control plane, the server that sends the emails.")}
        </Notice>
      )}
      {error && <ErrorNotice error={error} />}
      <LinesField
        label={t("Email addresses")}
        help={t("One per line. A new address receives a first email. Without any, no email is sent.")}
        value={addresses}
        onChange={setAddresses}
      />
      <Alternatives<Severity>
        legend={t("What is worth an email")}
        value={severity}
        onChange={setSeverity}
        options={[
          {
            value: "critical",
            label: t("Critical problems"),
            help: t("A service fails, or a cluster has no gateway left."),
          },
          {
            value: "warning",
            label: t("Warnings too"),
            help: t("An attack, a gateway that stops or saturates, wrong passwords."),
          },
          {
            value: "info",
            label: t("Everything"),
            help: t("A token budget nearly used up, a gateway to upgrade, a new administrator."),
          },
        ]}
      />
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Save")}
      </button>
    </form>
  );
}
