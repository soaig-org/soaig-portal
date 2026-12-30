import { useAccount } from "../account/AccountProvider";
import { Link, useRoute } from "../app/router";
import { useI18n } from "../i18n";
import { useGatewayPlugins } from "../plugins/GatewayPlugins";
import { Notice } from "../ui/Feedback";

/** Tells on every page that the gateways wait for plugins. The marketplace says more itself. */
export function MissingBanner() {
  const { t } = useI18n();
  const { administrator } = useAccount();
  const { missing } = useGatewayPlugins();
  const { page } = useRoute();
  if (missing.length === 0 || page === "marketplace") return null;
  return (
    <Notice tone="critical" title={t("Plugins are missing: {names}.", { names: missing.join(", ") })}>
      <p>
        {t("The gateways receive no change until they are installed.")}{" "}
        {administrator ? (
          <Link to={{ page: "marketplace" }}>{t("Install them")}</Link>
        ) : (
          t("Ask an administrator to install them.")
        )}
      </p>
    </Notice>
  );
}
