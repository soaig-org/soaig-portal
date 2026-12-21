import type { GatewayState } from "../api/types";
import { useI18n } from "../i18n";
import { Badge, type Tone } from "../ui/Badge";

const STATES: Record<GatewayState, { label: string; tone: Tone }> = {
  healthy: { label: "Up to date", tone: "good" },
  outdated: { label: "Updating", tone: "warning" },
  offline: { label: "Offline", tone: "critical" },
};

export function StateBadge({ state, refused }: { state: GatewayState; refused?: boolean }) {
  const { t } = useI18n();
  // A gateway that refused the last configuration keeps the previous one: it will not catch up alone.
  if (state === "outdated" && refused) return <Badge tone="critical">{t("Configuration refused")}</Badge>;
  return <Badge tone={STATES[state].tone}>{t(STATES[state].label)}</Badge>;
}
