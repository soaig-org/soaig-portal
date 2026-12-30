import type { InstalledPlugin, PluginManifest } from "../api/types";
import { useI18n } from "../i18n";
import { MoreAboutPlugin } from "../plugins/AboutPlugin";
import { Badge } from "../ui/Badge";
import { PluginLogo } from "../ui/PluginLogo";
import { aboutOf, type Entry, problemOf, updateOf, usableVersions } from "./versions";

interface Actions {
  onInstall(entry: Entry): void;
  onReplace(name: string): void;
  onShare(plugin: InstalledPlugin): void;
  onUninstall(name: string): void;
}

interface MarketplaceTableProps {
  installed: Entry[];
  available: Entry[];
  /** What the gateways have, by name. */
  manifests: Map<string, PluginManifest>;
  /** Nothing for who may only look. */
  actions?: Actions;
}

export function MarketplaceTable({ installed, available, manifests, actions }: MarketplaceTableProps) {
  const { t } = useI18n();
  const group = (title: string, entries: Entry[]) =>
    entries.length > 0 && (
      <tbody>
        <tr className="group">
          <th colSpan={actions ? 4 : 3} scope="rowgroup">
            {title}
          </th>
        </tr>
        {entries.map((entry) => (
          <PluginRow key={entry.name} entry={entry} manifest={manifests.get(entry.name)} actions={actions} />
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
            {actions && <td />}
          </tr>
        </thead>
        {group(t("Installed"), installed)}
        {group(t("Available"), available)}
      </table>
    </div>
  );
}

interface PluginRowProps {
  entry: Entry;
  manifest?: PluginManifest;
  actions?: Actions;
}

function PluginRow({ entry, manifest, actions }: PluginRowProps) {
  const { t } = useI18n();
  const { name, installed } = entry;
  const isUploaded = Boolean(installed?.uploaded_by);
  const about = aboutOf(entry, manifest);
  return (
    <tr>
      <th scope="row">
        <span className="plugin">
          <PluginLogo plugin={name} logo={about?.logo} />
          <span>
            {name}
            {about?.summary && <small>{t(about.summary)}</small>}
            {about && <MoreAboutPlugin plugin={about} />}
            {isUploaded && <Workspaces names={installed?.workspaces ?? null} />}
          </span>
        </span>
      </th>
      <td>
        <Versions entry={entry} bundled={manifest?.version} />
      </td>
      <td>
        <Publisher entry={entry} />
      </td>
      {actions && (
        <td className="row-actions">
          {isUploaded ? (
            <UploadedActions entry={entry} {...actions} />
          ) : (
            <InstallAction entry={entry} {...actions} />
          )}
          {installed && (
            <button
              type="button"
              className="button small danger"
              aria-label={t("Uninstall {name}", { name })}
              onClick={() => actions.onUninstall(name)}
            >
              {t("Uninstall")}
            </button>
          )}
        </td>
      )}
    </tr>
  );
}

function InstallAction({ entry, onInstall }: Actions & { entry: Entry }) {
  const { t } = useI18n();
  const { name, installed, offer } = entry;
  if (usableVersions(offer).length === 0) return null;
  // The window proposes the newest version first, and still lets one choose another.
  if (updateOf(entry))
    return (
      <button
        type="button"
        className="button small primary"
        aria-label={t("Update {name}", { name })}
        onClick={() => onInstall(entry)}
      >
        {t("Update")}
      </button>
    );
  return (
    <button
      type="button"
      className="button small"
      aria-label={installed ? t("Change version of {name}", { name }) : t("Install {name}", { name })}
      onClick={() => onInstall(entry)}
    >
      {installed ? t("Change version") : t("Install")}
    </button>
  );
}

function UploadedActions({ entry: { name, installed }, onReplace, onShare }: Actions & { entry: Entry }) {
  const { t } = useI18n();
  return (
    <>
      <button
        type="button"
        className="button small"
        aria-label={t("Workspaces of {name}", { name })}
        onClick={() => installed && onShare(installed)}
      >
        {t("Workspaces")}
      </button>
      <button
        type="button"
        className="button small"
        aria-label={t("Replace {name}", { name })}
        onClick={() => onReplace(name)}
      >
        {t("Replace")}
      </button>
    </>
  );
}

/** Who may use a plugin sent as a file. */
function Workspaces({ names }: { names: string[] | null }) {
  const { t } = useI18n();
  if (!names) return <small>{t("For all the workspaces")}</small>;
  if (names.length === 0) return <small>{t("For no workspace yet")}</small>;
  return <small>{t("Only for {names}", { names: names.join(", ") })}</small>;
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
  if (installed?.uploaded_by)
    return (
      <>
        <Badge tone="warning">{t("Not certified")}</Badge>
        <small>{t("sent by {name}", { name: installed.uploaded_by })}</small>
      </>
    );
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
