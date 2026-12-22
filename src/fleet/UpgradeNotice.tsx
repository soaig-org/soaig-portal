import type { Gateway } from "../api/types";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { Notice } from "../ui/Feedback";

/** Explains why a gateway should not stay on an older Soaig than the control plane. */
export function UpgradeNotice({ title, version }: { title: string; version: string }) {
  const { t } = useI18n();
  return (
    <Notice tone="warning" title={title}>
      {t(
        "The control plane runs Soaig {version}. An older gateway refuses a configuration with newer features.",
        {
          version,
        },
      )}
    </Notice>
  );
}

export function UpgradeBadge({ gateways }: { gateways: Gateway[] }) {
  const { t } = useI18n();
  const count = countToUpgrade(gateways);
  return count > 0 && <Badge tone="warning">{t("To upgrade: {count}", { count })}</Badge>;
}

export function countToUpgrade(gateways: Gateway[]): number {
  return gateways.filter((gateway) => gateway.upgrade_needed).length;
}
