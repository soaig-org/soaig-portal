import type { ReactNode } from "react";
import type { FindingName, FindingRequest, FindingRule } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { ScrollTable } from "../ui/ScrollTable";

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
  showsWorkspace?: boolean;
  onShow(request: FindingRequest): void;
}

export function RequestTable({ requests, everyRoute, showsWorkspace, onShow }: RequestTableProps) {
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
            {showsWorkspace && <th>{t("Workspace")}</th>}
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
              {showsWorkspace && <td>{request.workspace}</td>}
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
