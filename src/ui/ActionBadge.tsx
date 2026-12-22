import type { Change } from "../api/types";
import { useI18n } from "../i18n";
import { Badge, type Tone } from "./Badge";

const ACTIONS: Record<Change["action"], { label: string; tone: Tone }> = {
  create: { label: "Creation", tone: "good" },
  update: { label: "Change", tone: "warning" },
  delete: { label: "Deletion", tone: "critical" },
};

export function ActionBadge({ action }: { action: Change["action"] }) {
  const { t } = useI18n();
  const { label, tone } = ACTIONS[action];
  return <Badge tone={tone}>{t(label)}</Badge>;
}
