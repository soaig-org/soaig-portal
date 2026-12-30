import { useI18n } from "../i18n";
import { Notice } from "../ui/Feedback";

/** Where the browser says that the page is not in HTTPS, before the control plane refuses. */
export function ClearTextNotice() {
  const { t } = useI18n();
  if (window.isSecureContext !== false) return null;
  return (
    <Notice tone="warning" title={t("This page is not in HTTPS.")}>
      {t("The control plane refuses a private key that crosses the network in clear.")}
    </Notice>
  );
}
