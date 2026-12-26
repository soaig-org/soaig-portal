import type { StoredObject, TokenBudget } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { Usage } from "../ui/Usage";
import { NEARLY, shareOf, stateOf } from "./quotas";

interface QuotaTableProps {
  budgets: TokenBudget[];
  plugins: StoredObject[];
  /** Tells which workspace each consumer is in. */
  everyWorkspace: boolean;
}

export function QuotaTable({ budgets, plugins, everyWorkspace }: QuotaTableProps) {
  const { t, number, date } = useI18n();
  return (
    <div className="table-scroll">
      <table>
        <caption>{t("Consumers")}</caption>
        <thead>
          <tr>
            <th>{t("Consumer")}</th>
            {everyWorkspace && <th>{t("Workspace")}</th>}
            <th>{t("Period")}</th>
            <th>{t("Consumption")}</th>
            <th className="numeric">{t("Remaining")}</th>
            <th>{t("Back to zero")}</th>
            <th>{t("Budget")}</th>
          </tr>
        </thead>
        <tbody>
          {budgets.map((budget) => {
            const { workspace, consumer, plugin_id, window, limit } = budget;
            const plugin = plugins.find(({ id }) => id === plugin_id);
            return (
              <tr key={`${workspace}/${consumer}/${plugin_id}/${window}/${limit}`}>
                <th scope="row">
                  <Link to={{ page: "edit", workspace, kind: "consumers", name: consumer }}>{consumer}</Link>{" "}
                  <StateOfQuota budget={budget} />
                </th>
                {everyWorkspace && <td>{workspace}</td>}
                <td className="nowrap">{window === "day" ? t("Today") : t("This month")}</td>
                <td>
                  <Consumption budget={budget} />
                </td>
                <td className="numeric">{number(budget.remaining)}</td>
                <td className="nowrap">{date(budget.resets_at)}</td>
                <td>
                  {plugin ? (
                    <Link to={{ page: "edit", workspace, kind: "plugins", name: plugin.name }}>
                      {plugin.name}
                    </Link>
                  ) : (
                    "–"
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function StateOfQuota({ budget }: { budget: TokenBudget }) {
  const { t } = useI18n();
  const state = stateOf(budget);
  if (state === "used-up") return <Badge tone="critical">{t("Used up")}</Badge>;
  return state === "nearly" && <Badge tone="warning">{t("Nearly")}</Badge>;
}

function Consumption({ budget }: { budget: TokenBudget }) {
  const { t, number } = useI18n();
  const { consumer, window, used, limit } = budget;
  const period = window === "day" ? t("Today") : t("This month");
  return (
    <Usage
      text={t("{used} of {limit}", { used: number(used), limit: number(limit) })}
      label={t("Consumption of {name}, {period}", { name: consumer, period })}
      share={shareOf(budget)}
      warnsAt={NEARLY}
    />
  );
}
