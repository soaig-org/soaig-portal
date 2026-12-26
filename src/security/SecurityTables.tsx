import type { ReactNode } from "react";
import type { FindingName, FindingRequest, FindingRule } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { ScrollTable } from "../ui/ScrollTable";
import type { RouteSummary } from "./security";

/** The routes with something suspicious. Each one leads to what was found on it. */
export function RouteTable({ routes }: { routes: RouteSummary[] }) {
  const { t, number } = useI18n();
  // Rare: the column only takes room when it says something.
  const someNotInspected = routes.some(({ notInspected }) => notInspected > 0);
  return (
    <div className="table-scroll">
      <table>
        <caption>{t("Routes")}</caption>
        <thead>
          <tr>
            <th>{t("Route")}</th>
            <th>{t("Workspace")}</th>
            <th className="numeric">{t("Let through")}</th>
            <th className="numeric">{t("Refused")}</th>
            {someNotInspected && <th className="numeric">{t("Not inspected")}</th>}
          </tr>
        </thead>
        <tbody>
          {routes.map(({ workspace, route, passed, refused, notInspected }) => (
            <tr key={`${workspace}/${route}`}>
              <th scope="row">
                <Link to={{ page: "route-security", workspace, route }}>{route}</Link>
              </th>
              <td>{workspace}</td>
              <td className="numeric">{number(passed)}</td>
              <td className="numeric">{number(refused)}</td>
              {someNotInspected && <td className="numeric">{number(notInspected)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface RuleTableProps {
  rules: FindingRule[];
  /** What the user may do about a rule. */
  actionOf(rule: FindingRule): ReactNode;
}

export function RuleTable({ rules, actionOf }: RuleTableProps) {
  const { t, number } = useI18n();
  return (
    <ScrollTable label={t("Rules that match the most")}>
      <table>
        <caption>{t("Rules that match the most")}</caption>
        <thead>
          <tr>
            <th>{t("Rule")}</th>
            <th>{t("Last field")}</th>
            <th className="numeric">{t("Requests")}</th>
            <td />
          </tr>
        </thead>
        <tbody>
          {rules.map((rule) => (
            <tr key={`${rule.plugin_id}/${rule.id ?? rule.name}`}>
              <th scope="row">
                {rule.message ?? rule.name} {rule.id && <code>{rule.id}</code>}
              </th>
              <td>{rule.field ? <code>{rule.field}</code> : "–"}</td>
              <td className="numeric">{number(rule.requests)}</td>
              <td className="row-actions">{actionOf(rule)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollTable>
  );
}

const FINDINGS: Record<Exclude<FindingName, "attack">, string> = {
  unreadable: "Unreadable body",
  incomplete: "Body too large",
  failed: "Engine without answer",
  banned: "Banned address",
  under_attack: "No key during an attack",
};

interface RequestTableProps {
  requests: FindingRequest[];
  /** Tells on which route each request arrived. */
  everyRoute?: boolean;
  onShow(request: FindingRequest): void;
}

export function RequestTable({ requests, everyRoute = false, onShow }: RequestTableProps) {
  const { t, date } = useI18n();
  return (
    <div className="table-scroll">
      <table>
        <caption>{t("Last suspicious requests")}</caption>
        <thead>
          <tr>
            <th>{t("Date")}</th>
            <th>{t("Request")}</th>
            {everyRoute && <th>{t("Route")}</th>}
            <th>{t("Client")}</th>
            <th>{t("Result")}</th>
            <td />
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => (
            <tr key={request.request_id}>
              <td className="nowrap">{date(request.at)}</td>
              <td className="request">
                <code>
                  {request.method} {request.path}
                </code>
                {request.finding !== "attack" && <small> {t(FINDINGS[request.finding])}</small>}
              </td>
              {everyRoute && (
                <td>
                  <Link to={{ page: "route-security", workspace: request.workspace, route: request.route }}>
                    {request.route}
                  </Link>
                </td>
              )}
              <td>{request.consumer ?? request.client}</td>
              <td>
                {request.refused ? (
                  <Badge tone="good">{t("Blocked")}</Badge>
                ) : (
                  <Badge tone="warning">{t("Passed")}</Badge>
                )}
              </td>
              <td className="row-actions">
                <button
                  type="button"
                  className="button small"
                  aria-label={t("Details of {name}", { name: `${request.method} ${request.path}` })}
                  onClick={() => onShow(request)}
                >
                  {t("Details")}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
