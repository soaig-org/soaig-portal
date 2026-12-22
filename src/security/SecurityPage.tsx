import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import type { FindingRequest, Findings, MatchedRule } from "../api/types";
import { Link, navigate } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { AttackChart } from "./AttackChart";
import { ExceptionDialog, type FalsePositive } from "./ExceptionDialog";
import { FirstItems } from "./FirstItems";
import { RequestDialog } from "./RequestDialog";
import { RequestTable, RouteTable, RuleTable } from "./SecurityTables";
import {
  exceptionField,
  exceptionsOf,
  hoursOf,
  inWorkspace,
  isIgnored,
  mayIgnore,
  routesOf,
  WAF,
} from "./security";
import { useSecurity } from "./useSecurity";

/** The attacks of the last 24 hours, and what to do about the false ones. */
export function SecurityPage({ workspace }: { workspace?: string }) {
  const { t } = useI18n();
  const { workspaces = [] } = useWorkspaces();
  const { findings, plugins, manifest, error, reload } = useSecurity();
  const { mayEdit } = useAccount();
  const [shown, setShown] = useState<FindingRequest>();
  const [target, setTarget] = useState<FalsePositive>();

  const actionOf = (pluginId: string, rule: Pick<MatchedRule, "id" | "message">, field = "") => {
    const plugin = plugins?.find(({ id }) => id === pluginId);
    const { id, message } = rule;
    if (!plugin || !mayEdit(plugin.workspace) || !mayIgnore(id, manifest)) return null;
    if (isIgnored(exceptionsOf(plugin), { id, field }))
      return <span className="hint">{t("Now ignored")}</span>;
    const ignore = () => {
      setShown(undefined);
      setTarget({ plugin, id, message, field: exceptionField(field, manifest) });
    };
    return (
      <button
        type="button"
        className="button small"
        aria-label={t("Ignore the rule {id}", { id })}
        onClick={ignore}
      >
        {t("Ignore…")}
      </button>
    );
  };

  const visible = findings && inWorkspace(findings, workspace);
  const isProtected = plugins?.some((plugin) => !workspace || plugin.workspace === workspace);
  return (
    <>
      <PageHeader title={t("Security")}>
        <select
          aria-label={t("Workspace")}
          value={workspace ?? ""}
          onChange={(e) => navigate({ page: "security", workspace: e.target.value })}
        >
          <option value="">{t("Every workspace")}</option>
          {workspaces.map(({ name }) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </PageHeader>
      {error && <ErrorNotice error={error} />}
      {(!visible || !plugins) && !error && <Loading />}
      {visible && visible.counts.length > 0 && (
        <div className="security">
          <Summary findings={visible} />
          <FirstItems items={routesOf(visible)}>{(routes) => <RouteTable routes={routes} />}</FirstItems>
          <FirstItems items={visible.rules}>
            {(rules) => (
              <RuleTable rules={rules} actionOf={(rule) => actionOf(rule.plugin_id, rule, rule.field)} />
            )}
          </FirstItems>
          <FirstItems items={visible.requests}>
            {(requests) => <RequestTable requests={requests} onShow={setShown} />}
          </FirstItems>
          <p className="hint">
            {t(
              "The gateways keep these findings in memory for 24 hours, with the last 20 requests of each route. One that restarts forgets its own.",
            )}
          </p>
        </div>
      )}
      {visible?.counts.length === 0 && plugins && (
        <Nothing isProtected={isProtected ?? false} workspace={workspace} />
      )}
      {shown && (
        <RequestDialog
          request={shown}
          actionOf={(rule) => actionOf(shown.plugin_id, rule, rule.fields[0])}
          onClose={() => setShown(undefined)}
        />
      )}
      {target && (
        <ExceptionDialog
          target={target}
          onClose={() => setTarget(undefined)}
          onSaved={() => {
            setTarget(undefined);
            reload();
          }}
        />
      )}
    </>
  );
}

function Summary({ findings }: { findings: Findings }) {
  const { t, number } = useI18n();
  const routes = routesOf(findings);
  const sum = (field: "passed" | "refused" | "notInspected") =>
    routes.reduce((total, route) => total + route[field], 0);
  return (
    <section className="band lights">
      <dl className="figures">
        <div className="main-figure">
          <dt>{t("Suspicious requests in 24 hours")}</dt>
          <dd>{number(sum("passed") + sum("refused"))}</dd>
        </div>
        <div>
          <dt>{t("Let through")}</dt>
          <dd>{number(sum("passed"))}</dd>
        </div>
        <div>
          <dt>{t("Refused")}</dt>
          <dd>{number(sum("refused"))}</dd>
        </div>
        <div>
          <dt>{t("Not inspected")}</dt>
          <dd>{number(sum("notInspected"))}</dd>
        </div>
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
      {mayEdit(target) && (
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
