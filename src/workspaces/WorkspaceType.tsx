import type { WorkspaceType } from "../api/types";
import { type I18n, useI18n } from "../i18n";
import { Badge } from "../ui/Badge";

const LABELS: Record<WorkspaceType, string> = {
  production: "Production",
  "non-production": "Non-production",
};

export const WORKSPACE_TYPES = Object.keys(LABELS) as WorkspaceType[];

export const typeLabel = (t: I18n["t"], type: WorkspaceType) => t(LABELS[type]);

/** Whether a workspace serves production. Nothing when nobody said it. */
export function TypeBadge({ type }: { type?: WorkspaceType | null }) {
  const { t } = useI18n();
  if (!type) return null;
  return <Badge tone={type === "production" ? "strong" : "neutral"}>{typeLabel(t, type)}</Badge>;
}
