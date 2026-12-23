import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import type { FindingRequest, MatchedRule } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { FirstItems } from "../ui/FirstItems";
import { PageHeader } from "../ui/PageHeader";
import { ExceptionDialog, type FalsePositive } from "./ExceptionDialog";
import { RequestDialog } from "./RequestDialog";
import { RequestTable, RuleTable } from "./SecurityTables";
import { exceptionField, exceptionsOf, isIgnored, mayIgnore, onRoute, routesOf } from "./security";
import { useSecurity } from "./useSecurity";

/** Why requests of a route look like attacks, and what to do about the false ones. */
export function RouteSecurityPage({ workspace, route }: { workspace: string; route: string }) {
  const { t } = useI18n();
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

  const visible = findings && onRoute(findings, workspace, route);
  const isQuiet = visible && routesOf(visible).length === 0;
  return (
    <>
      <PageHeader title={route} parent={{ label: t("Security"), to: { page: "security" } }}>
        <Link to={{ page: "edit", workspace, kind: "routes", name: route }} className="button">
          {t("Open the route")}
        </Link>
      </PageHeader>
      {error && <ErrorNotice error={error} />}
      {(!visible || !plugins) && !error && <Loading />}
      {visible && !isQuiet && (
        <div className="security">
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
      {isQuiet && (
        <div className="empty">
          <h2>{t("Nothing suspicious in the last 24 hours")}</h2>
        </div>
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
