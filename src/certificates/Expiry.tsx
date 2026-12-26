import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";

/** As the control plane, which opens a problem then. */
const SOON = 14 * 86_400_000;

interface ExpiryProps {
  notAfter: string;
  /** The control plane renews it: the end of a short one is no news. */
  isRenewed?: boolean;
}

/** When a certificate expires, and whether it matters now. */
export function Expiry({ notAfter, isRenewed = false }: ExpiryProps) {
  const { t, date } = useI18n();
  const left = Date.parse(notAfter) - Date.now();
  return (
    <>
      <span className="nowrap">{date(notAfter)}</span>{" "}
      {left <= 0 && <Badge tone="critical">{t("Expired")}</Badge>}
      {left > 0 && left < SOON && !isRenewed && <Badge tone="warning">{t("Expires soon")}</Badge>}
    </>
  );
}
