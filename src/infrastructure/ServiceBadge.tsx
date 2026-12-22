import type { ServiceActivity } from "../api/types";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";

/** What the gateways say of a service: OK, or the error that they saw. */
export function ServiceBadge({ activity }: { activity?: ServiceActivity }) {
  const { t } = useI18n();
  if (!activity) return <Badge tone="neutral">{t("No traffic")}</Badge>;
  if (activity.state === "ok") return <Badge tone="good">OK</Badge>;
  const { last_error_status: status, unhealthy_targets = 0, targets = 0 } = activity;
  return (
    <Badge tone={activity.state === "error" ? "critical" : "warning"}>
      {status
        ? `HTTP ${status}`
        : t("Targets down: {down}/{total}", { down: unhealthy_targets, total: targets })}
    </Badge>
  );
}
