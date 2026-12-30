import { useI18n } from "../i18n";
import { useGatewayPlugins } from "../plugins/GatewayPlugins";

interface PluginLogoProps {
  plugin: string;
  /** The one of the marketplace. Without it, the one that the gateways have. */
  logo?: string;
}

/** The logo that a plugin carries, with a warning when nobody certified it. */
export function PluginLogo({ plugin, logo }: PluginLogoProps) {
  const { t } = useI18n();
  const { uploaded, logos } = useGatewayPlugins();
  const drawing = <Drawing logo={logo ?? logos?.get(plugin)} isKnown={Boolean(logos)} />;
  if (!uploaded.has(plugin)) return drawing;
  return (
    <span className="uncertified-logo" title={t("Not certified")}>
      {drawing}
      <svg className="warning-sign" viewBox="0 0 24 24" role="img" aria-label={t("Not certified")}>
        <path className="shape" d="M12 3.2L22 20.5H2z" />
        <path className="mark" d="M12 9.5v5M12 17.4v.1" />
      </svg>
    </span>
  );
}

/** Someone else may have drawn the logo. In an image, a browser runs no script and loads nothing. */
function Drawing({ logo, isKnown }: { logo?: string; isKnown: boolean }) {
  if (logo)
    return <img className="plugin-logo" src={`data:image/svg+xml,${encodeURIComponent(logo)}`} alt="" />;
  return (
    <svg className="plugin-logo" viewBox="0 0 24 24" aria-hidden="true">
      {/* A plug, for a plugin without a logo. */}
      {isKnown && <path d="M6 8h12v4a6 6 0 0 1-12 0zM9 3v5M15 3v5M12 18v3" />}
    </svg>
  );
}
