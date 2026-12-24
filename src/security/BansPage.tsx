import { useAccount } from "../account/AccountProvider";
import { Link, navigate } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { FirstItems } from "../ui/FirstItems";
import { PageHeader } from "../ui/PageHeader";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { BanTable } from "./BanTable";
import { IdleBans } from "./IdleBans";
import { BAN, bansOf, countOf, inWorkspace } from "./security";
import { useSecurity } from "./useSecurity";

const SHOWN = 20;

/** The addresses that the gateways refuse for a while, and how to let one in again. */
export function BansPage({ workspace }: { workspace?: string }) {
  const { t, number } = useI18n();
  const { workspaces = [] } = useWorkspaces();
  const { findings, bans, plugins, error, reloadBans } = useSecurity();
  const visible = bans && bansOf(bans, workspace);
  const present = plugins?.filter((plugin) => !workspace || plugin.workspace === workspace);
  const refused = findings ? countOf(inWorkspace(findings, workspace), "banned") : 0;
  return (
    <>
      <PageHeader
        title={t("Banned addresses")}
        parent={{ label: t("Security"), to: { page: "security", workspace } }}
      >
        <select
          aria-label={t("Workspace")}
          value={workspace ?? ""}
          onChange={(e) => navigate({ page: "bans", workspace: e.target.value })}
        >
          <option value="">{t("Every workspace")}</option>
          {workspaces.map(({ name }) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </PageHeader>
      {error && <ErrorNotice error={error} />}
      {(!visible || !present) && !error && <Loading />}
      {present && <IdleBans plugins={present} />}
      {visible && visible.length > 0 && (
        <div className="security">
          <FirstItems items={visible} count={SHOWN}>
            {(shown) => <BanTable bans={shown} everyWorkspace={!workspace} onLifted={reloadBans} />}
          </FirstItems>
          <p className="hint">
            {t("Requests refused in 24 hours because of a ban: {count}.", { count: number(refused) })}{" "}
            {t(
              "The gateways report a ban within 10 seconds. To never ban an address, add it to “never” in the plugin.",
            )}
          </p>
        </div>
      )}
      {visible?.length === 0 && present && (
        <Nothing isOn={present.some(({ plugin }) => plugin === BAN)} workspace={workspace} />
      )}
    </>
  );
}

function Nothing({ isOn, workspace }: { isOn: boolean; workspace?: string }) {
  const { t } = useI18n();
  const { mayEdit } = useAccount();
  const { current } = useWorkspaces();
  const target = workspace ?? current;
  if (isOn) {
    return (
      <div className="empty">
        <h2>{t("No address is banned")}</h2>
        <p>{t("An address appears here once enough of its requests were refused.")}</p>
      </div>
    );
  }
  return (
    <div className="empty">
      <h2>{t("No plugin bans the addresses that attack")}</h2>
      <p>
        {t(
          "The plugin ban refuses for a while the addresses that attack, or pass their limits, again and again.",
        )}
      </p>
      {mayEdit(target) && (
        <Link
          to={{ page: "new", workspace: target, kind: "plugins", preset: { plugin: BAN } }}
          className="button primary"
        >
          {t("Turn on the plugin ban")}
        </Link>
      )}
    </div>
  );
}
