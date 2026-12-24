import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import type { Ban, Findings, PluginManifest, StoredObject } from "../api/types";
import { Link, navigate } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useIsAllowed, useWorkspaces } from "../workspaces/WorkspacesProvider";
import { AttackChart } from "./AttackChart";
import { AttacksByCountry } from "./AttacksByCountry";
import { CountryAttacks } from "./CountryAttacks";
import { IdleBans } from "./IdleBans";
import { RouteTable } from "./SecurityTables";
import { bansOf, hoursOf, inWorkspace, routesOf, WAF } from "./security";
import { UnderAttackDialog } from "./UnderAttackDialog";
import { UnderAttackNotice } from "./UnderAttackNotice";
import { isActive, modeOf, UNDER_ATTACK } from "./underAttack";
import { useSecurity } from "./useSecurity";

/** The attacks of the last 24 hours, and the routes that they target. */
export function SecurityPage({ workspace }: { workspace?: string }) {
  const { t } = useI18n();
  const { workspaces = [] } = useWorkspaces();
  const { findings, bans = [], plugins, attackManifest, error, reload } = useSecurity();
  const visible = findings && inWorkspace(findings, workspace);
  const routes = visible && routesOf(visible);
  const visibleBans = bansOf(bans, workspace);
  const [country, setCountry] = useState<string>();
  const present = plugins?.filter((plugin) => !workspace || plugin.workspace === workspace);
  return (
    <>
      {present?.filter(isActive).map((plugin) => (
        <UnderAttackNotice key={plugin.id} plugin={plugin} findings={findings} onChange={reload} />
      ))}
      <PageHeader title={t("Security")}>
        <select
          aria-label={t("Workspace")}
          value={workspace ?? ""}
          onChange={(e) => {
            setCountry(undefined);
            navigate({ page: "security", workspace: e.target.value });
          }}
        >
          <option value="">{t("Every workspace")}</option>
          {workspaces.map(({ name }) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <Link to={{ page: "bans", workspace }} className="button">
          {t("Banned addresses")}
        </Link>
        {plugins && attackManifest && (
          <UnderAttackButton
            workspace={workspace}
            manifest={attackManifest}
            plugins={plugins}
            onStarted={reload}
          />
        )}
      </PageHeader>
      {error && <ErrorNotice error={error} />}
      {present && <IdleBans plugins={present} />}
      {(!visible || !plugins) && !error && <Loading />}
      {visible && routes && routes.length > 0 && (
        <div className="security">
          <Summary findings={visible} bans={visibleBans} />
          <AttacksByCountry findings={visible} bans={visibleBans} chosen={country} onChoose={setCountry} />
          {country ? (
            <CountryAttacks findings={visible} country={country} onClose={() => setCountry(undefined)} />
          ) : (
            <RouteTable routes={routes} />
          )}
        </div>
      )}
      {routes?.length === 0 && present && (
        <Nothing isProtected={present.some(({ plugin }) => plugin === WAF)} workspace={workspace} />
      )}
    </>
  );
}

interface UnderAttackButtonProps {
  workspace?: string;
  manifest: PluginManifest;
  plugins: StoredObject[];
  onStarted(): void;
}

/** Turns the mode on for the workspace of the page, or the current one when it shows all of them. */
function UnderAttackButton({ workspace, manifest, plugins, onStarted }: UnderAttackButtonProps) {
  const { t } = useI18n();
  const { mayEdit } = useAccount();
  const { current } = useWorkspaces();
  const [isOpen, setIsOpen] = useState(false);
  const target = workspace ?? current;
  const isAllowed = useIsAllowed(target, UNDER_ATTACK);
  const known = modeOf(plugins, target);
  if (!mayEdit(target) || !isAllowed || (known && isActive(known))) return null;
  return (
    <>
      <button type="button" className="button" onClick={() => setIsOpen(true)}>
        {t("Under attack…")}
      </button>
      {isOpen && (
        <UnderAttackDialog
          workspace={target}
          manifest={manifest}
          plugins={plugins}
          onStarted={() => {
            setIsOpen(false);
            onStarted();
          }}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

function Summary({ findings, bans }: { findings: Findings; bans: Ban[] }) {
  const { t, number } = useI18n();
  const routes = routesOf(findings);
  const sum = (field: "passed" | "refused" | "notInspected") =>
    routes.reduce((total, route) => total + route[field], 0);
  const notInspected = sum("notInspected");
  return (
    <section className="band lights">
      <dl className="figures">
        <div className="main-figure">
          <dt>{t("Suspicious requests in 24 hours")}</dt>
          <dd>{number(sum("passed") + sum("refused"))}</dd>
        </div>
        <div>
          <dt data-series="passed">{t("Let through")}</dt>
          <dd>{number(sum("passed"))}</dd>
        </div>
        <div>
          <dt data-series="refused">{t("Refused")}</dt>
          <dd>{number(sum("refused"))}</dd>
        </div>
        {bans.length > 0 && (
          <div>
            <dt>{t("Banned addresses")}</dt>
            <dd>{number(bans.length)}</dd>
          </div>
        )}
        {notInspected > 0 && (
          <div>
            <dt>{t("Not inspected")}</dt>
            <dd>{number(notInspected)}</dd>
          </div>
        )}
      </dl>
      <AttackChart hours={hoursOf(findings)} />
    </section>
  );
}

function Nothing({ isProtected, workspace }: { isProtected: boolean; workspace?: string }) {
  const { t } = useI18n();
  const { mayEdit } = useAccount();
  const { current } = useWorkspaces();
  const target = workspace ?? current;
  const isAllowed = useIsAllowed(target, WAF);
  if (isProtected) {
    return (
      <div className="empty">
        <h2>{t("Nothing suspicious in the last 24 hours")}</h2>
        <p>{t("The gateways report what the plugin waf finds within 10 seconds.")}</p>
      </div>
    );
  }
  return (
    <div className="empty">
      <h2>{t("No route looks for attacks")}</h2>
      <p>
        {t(
          "The plugin waf finds them with the rules of OWASP. It only detects at first, and refuses nothing.",
        )}
      </p>
      {mayEdit(target) && isAllowed && (
        <Link
          to={{ page: "new", workspace: target, kind: "plugins", preset: { plugin: WAF } }}
          className="button primary"
        >
          {t("Turn on the plugin waf")}
        </Link>
      )}
    </div>
  );
}
