import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import type { Ban, Findings, PluginManifest, StoredObject } from "../api/types";
import { Link, navigate } from "../app/router";
import { useI18n } from "../i18n";
import { TurnOnPlugin } from "../plugins/TurnOnPlugin";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useCountryNames } from "../ui/useCountryNames";
import { WorkspaceFilter } from "../workspaces/WorkspaceFilter";
import { useIsAllowed, useWorkspaces } from "../workspaces/WorkspacesProvider";
import { AlertTable } from "./AlertTable";
import { AttackChart } from "./AttackChart";
import { AttacksByCountry } from "./AttacksByCountry";
import { IdleBans } from "./IdleBans";
import { LastRequests } from "./LastRequests";
import { bansOf, fromCountry, hoursOf, inWorkspace, routesOf, WAF } from "./security";
import { UnderAttackDialog } from "./UnderAttackDialog";
import { UnderAttackNotice } from "./UnderAttackNotice";
import { isActive, modeOf, UNDER_ATTACK } from "./underAttack";
import { useSecurity } from "./useSecurity";

/** The attacks of the last 24 hours, the workspaces and routes that they target, and the last ones. */
export function SecurityPage({ workspace }: { workspace?: string }) {
  const { t } = useI18n();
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
        <WorkspaceFilter
          value={workspace}
          onChange={(name) => {
            setCountry(undefined);
            navigate({ page: "security", workspace: name });
          }}
        />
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
          {country && <ChosenCountry country={country} onClose={() => setCountry(undefined)} />}
          <Alerts findings={country ? fromCountry(visible, country) : visible} showsWorkspace={!workspace} />
        </div>
      )}
      {routes?.length === 0 && present && (
        <Nothing isProtected={present.some(({ plugin }) => plugin === WAF)} workspace={workspace} />
      )}
    </>
  );
}

function ChosenCountry({ country, onClose }: { country: string; onClose(): void }) {
  const { t } = useI18n();
  const nameOf = useCountryNames();
  return (
    <div className="chosen-country">
      <h2>{nameOf(country)}</h2>
      <button type="button" className="button small" onClick={onClose}>
        {t("Every country")}
      </button>
    </div>
  );
}

interface AlertsProps {
  findings: Parameters<typeof routesOf>[0] & Pick<Findings, "requests">;
  showsWorkspace: boolean;
}

/** Where the attacks arrive, and the last ones. */
function Alerts({ findings, showsWorkspace }: AlertsProps) {
  const routes = routesOf(findings);
  return (
    <>
      {routes.length > 0 && <AlertTable routes={routes} />}
      <LastRequests requests={findings.requests} showsWorkspace={showsWorkspace} />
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
        <p>{t("What the plugin waf finds appears here with the next report of the gateways.")}</p>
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
        <TurnOnPlugin plugin={WAF}>
          <Link
            to={{ page: "new", workspace: target, kind: "plugins", preset: { plugin: WAF } }}
            className="button primary"
          >
            {t("Turn on the plugin waf")}
          </Link>
        </TurnOnPlugin>
      )}
    </div>
  );
}
