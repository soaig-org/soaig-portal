import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { PluginLogo } from "../ui/PluginLogo";
import { type Entry, problemOf, updateOf, usableVersions } from "./versions";

interface Actions {
  onInstall(entry: Entry): void;
  onUninstall(name: string): void;
}

interface MarketplaceTableProps extends Actions {
  installed: Entry[];
  available: Entry[];
  /** The versions that the gateways have, by name. */
  bundled: Map<string, string>;
}

export function MarketplaceTable({ installed, available, bundled, ...actions }: MarketplaceTableProps) {
  const { t } = useI18n();
  const group = (title: string, entries: Entry[]) =>
    entries.length > 0 && (
      <tbody>
        <tr className="group">
          <th colSpan={4} scope="rowgroup">
            {title}
          </th>
        </tr>
        {entries.map((entry) => (
          <PluginRow key={entry.name} entry={entry} bundled={bundled.get(entry.name)} {...actions} />
        ))}
      </tbody>
    );
  return (
    <div className="table-scroll marketplace">
      <table>
        <thead>
          <tr>
            <th>{t("Plugin")}</th>
            <th>{t("Version")}</th>
            <th>{t("Publisher")}</th>
            <td />
          </tr>
        </thead>
        {group(t("Installed"), installed)}
        {group(t("Available"), available)}
      </table>
    </div>
  );
}

function PluginRow({ entry, bundled, onInstall, onUninstall }: Actions & { entry: Entry; bundled?: string }) {
  const { t } = useI18n();
  const { name, installed, offer } = entry;
  const canInstall = usableVersions(offer).length > 0;
  return (
    <tr>
      <th scope="row">
        <span className="plugin">
          <PluginLogo plugin={name} />
          <span>
            {name}
            {offer?.summary && <small>{t(offer.summary)}</small>}
          </span>
        </span>
      </th>
      <td>
        <Versions entry={entry} bundled={bundled} />
      </td>
      <td>
        <Publisher entry={entry} />
      </td>
      <td className="row-actions">
        {canInstall && (
          <button
            type="button"
            className="button small"
            aria-label={
              installed ? t("Change the version of {name}", { name }) : t("Install {name}", { name })
            }
            onClick={() => onInstall(entry)}
          >
            {installed ? t("Change version") : t("Install")}
          </button>
        )}
        {installed && (
          <button
            type="button"
            className="button small danger"
            aria-label={t("Uninstall {name}", { name })}
            onClick={() => onUninstall(name)}
          >
            {t("Uninstall")}
          </button>
        )}
      </td>
    </tr>
  );
}

function Versions({ entry, bundled }: { entry: Entry; bundled?: string }) {
  const { t, ago, explain } = useI18n();
  const { installed, offer } = entry;
  const update = updateOf(entry);
  const problem = problemOf(entry);
  const shown = installed?.version ?? (usableVersions(offer)[0] ?? offer?.versions[0])?.version;
  return (
    <>
      {shown}{" "}
      {update && <Badge tone="warning">{t("Update available: {version}", { version: update })}</Badge>}
      {installed && <small>{t("installed {time}", { time: ago(installed.installed_at) })}</small>}
      {!installed && bundled && (
        <small>{t("In the image of the gateways: {version}", { version: bundled })}</small>
      )}
      {problem && <small className="problem">{explain(problem)}</small>}
    </>
  );
}

function Publisher({ entry: { installed, offer } }: { entry: Entry }) {
  const { t } = useI18n();
  const { repository = "", third_party } = installed ?? offer ?? {};
  return (
    <>
      <a href={repository} target="_blank" rel="noreferrer">
        {offer?.author ?? repository.replace("https://", "")}
      </a>{" "}
      {third_party && <Badge tone="warning">{t("Third party")}</Badge>}
      {offer?.license && <small>{offer.license}</small>}
    </>
  );
}
