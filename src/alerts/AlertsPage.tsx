import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { PageHeader } from "../ui/PageHeader";
import { AlertsForm } from "./AlertsForm";

/** Who receives the problems of the whole installation. */
export function AlertsPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("Email alerts")} />
      <p className="summary">
        {t("One email when a problem starts, one when it ends, for every workspace and the control plane.")}{" "}
        <Link to={{ page: "workspaces" }}>{t("Each workspace also has its own addresses.")}</Link>
      </p>
      <AlertsForm />
    </>
  );
}
