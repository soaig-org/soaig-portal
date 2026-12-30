import type { ReactNode } from "react";
import { useAccount } from "../account/AccountProvider";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { useGatewayPlugins } from "./GatewayPlugins";

interface TurnOnPluginProps {
  plugin: string;
  /** What to show when the gateways have the plugin. */
  children: ReactNode;
}

/** The way to a plugin, or first to its installation when the gateways do not have it. */
export function TurnOnPlugin({ plugin, children }: TurnOnPluginProps) {
  const { t } = useI18n();
  const { administrator } = useAccount();
  if (useGatewayPlugins().has(plugin)) return children;
  if (!administrator)
    return <p>{t("Ask an administrator to install the plugin {name}.", { name: plugin })}</p>;
  return (
    <Link to={{ page: "marketplace" }} className="button primary">
      {t("Install the plugin {name}", { name: plugin })}
    </Link>
  );
}
