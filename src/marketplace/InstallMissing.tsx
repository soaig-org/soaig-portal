import { useApi } from "../api/session";
import type { OfferedPlugin } from "../api/types";
import { useI18n } from "../i18n";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { useSubmit } from "../ui/useSubmit";
import { usableVersions } from "./versions";

interface InstallMissingProps {
  missing: string[];
  offers: OfferedPlugin[];
  /** Only an administrator has the button. */
  editable: boolean;
  onInstalled(names: string[]): void;
}

/** Installs what an update of Soaig took out of the image, in one action. */
export function InstallMissing({ missing, offers, editable, onInstalled }: InstallMissingProps) {
  const { t } = useI18n();
  const api = useApi();
  const plugins = missing.map((name) => {
    const [newest] = usableVersions(offers.find((offer) => offer.name === name));
    return { name, version: newest?.version };
  });
  const offered = plugins.flatMap(({ name, version }) => (version ? [{ name, version }] : []));
  const { onSubmit, error, busy } = useSubmit(async () => {
    const installed: string[] = [];
    try {
      for (const { name, version } of offered) {
        await api.installPlugin(name, version);
        installed.push(name);
      }
    } finally {
      if (installed.length > 0) onInstalled(installed);
    }
  });
  return (
    <Notice tone="critical" title={t("Plugins are missing")}>
      <p>
        {t(
          "The configuration uses them, and the image of the gateways no longer has them. The gateways receive no change until all of them are installed.",
        )}
      </p>
      <ul>
        {plugins.map(({ name, version }) => (
          <li key={name}>
            <code>{name}</code> {version ?? t("not in the marketplace, send it as a file")}
          </li>
        ))}
      </ul>
      {error && <ErrorNotice error={error} />}
      {editable && offered.length > 0 && (
        <form className="actions" onSubmit={onSubmit}>
          <button type="submit" className="button primary" aria-disabled={busy}>
            {t("Install them")}
          </button>
        </form>
      )}
    </Notice>
  );
}
