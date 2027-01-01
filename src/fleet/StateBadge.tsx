import type { GatewayState } from "../api/types";
import { useI18n } from "../i18n";
import { Badge, type Tone } from "../ui/Badge";

/** About the configuration, not the version of Soaig: see UpgradeNotice. */
const STATES: Record<GatewayState, { label: string; tone: Tone }> = {
  healthy: { label: "Synchronized", tone: "good" },
  outdated: { label: "Synchronizing", tone: "warning" },
  offline: { label: "Offline", tone: "critical" },
};

interface StateBadgeProps {
  state: GatewayState;
  refused?: boolean;
  /** Last report of the gateway: only its absence is worth telling. */
  lastSeenAt?: string;
}

export function StateBadge({ state, refused, lastSeenAt }: StateBadgeProps) {
  const { t, date, elapsed } = useI18n();
  // It will not catch up alone. It is "healthy" when it runs the last configuration and refused the
  // signing keys that came after: it will refuse the next one.
  if (state !== "offline" && refused) return <Badge tone="critical">{t("Configuration refused")}</Badge>;
  if (state === "offline" && lastSeenAt)
    return (
      <Badge tone="critical" title={t("Last report: {date}", { date: date(lastSeenAt) })}>
        {t("Offline for {duration}", { duration: elapsed(lastSeenAt) })}
      </Badge>
    );
  return <Badge tone={STATES[state].tone}>{t(STATES[state].label)}</Badge>;
}
