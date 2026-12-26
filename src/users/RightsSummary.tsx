import { EVERY_WORKSPACE, type Rights, type Role } from "../api/types";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";

export const ROLE_LABELS: Record<Role, string> = { viewer: "Viewer", editor: "Editor", none: "No access" };

/** What someone may do, in a few words. */
export function RightsSummary({ rights: { administrator, roles } }: { rights: Rights }) {
  const { t } = useI18n();
  if (administrator) return <Badge tone="warning">{t("Administrator")}</Badge>;
  const texts = Object.entries(roles).map(([workspace, role]) => {
    return t("{workspace}: {role}", {
      workspace: workspace === EVERY_WORKSPACE ? t("every workspace") : workspace,
      role: t(ROLE_LABELS[role]).toLowerCase(),
    });
  });
  return texts.length > 0 ? texts.join(", ") : t("No role: this user sees no workspace.");
}
