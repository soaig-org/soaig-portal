import type { CostBudget } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { useMoney } from "./useMoney";

/** A bar cannot go past its end: it turns red just before. */
const ALMOST_ALL = 0.9999;

const shareOf = ({ spent, budget }: CostBudget) => spent / budget;

interface BudgetTableProps {
  budgets: CostBudget[];
  /** Tells which workspace each budget is in. */
  showsWorkspace: boolean;
}

/** What is spent of each budget this month, the closest to its end first. */
export function BudgetTable({ budgets, showsWorkspace }: BudgetTableProps) {
  const { t } = useI18n();
  return (
    <div className="table-scroll">
      <table>
        <caption>{t("Budgets of the month")}</caption>
        <thead>
          <tr>
            <th>{t("Budget")}</th>
            {showsWorkspace && <th>{t("Workspace")}</th>}
            <th>{t("Spent")}</th>
            <th>{t("Calls covered")}</th>
            <th>{t("Once it is spent")}</th>
          </tr>
        </thead>
        <tbody>
          {[...budgets]
            .sort((a, b) => shareOf(b) - shareOf(a))
            .map((budget) => (
              <tr key={budget.plugin_id}>
                <th scope="row">
                  <Link
                    to={{ page: "edit", workspace: budget.workspace, kind: "plugins", name: budget.name }}
                  >
                    {budget.name}
                  </Link>{" "}
                  <StateOfBudget budget={budget} />
                </th>
                {showsWorkspace && <td>{budget.workspace}</td>}
                <td>
                  <Spent budget={budget} />
                </td>
                <td>
                  <Scope budget={budget} />
                </td>
                <td>{budget.over_budget === "block" ? t("The calls are refused") : t("An alert only")}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

function StateOfBudget({ budget }: { budget: CostBudget }) {
  const { t } = useI18n();
  const share = shareOf(budget);
  if (share >= 1)
    return (
      <Badge tone="critical">{budget.over_budget === "block" ? t("Calls refused") : t("Over budget")}</Badge>
    );
  return share >= budget.alert_at && <Badge tone="warning">{t("Nearly spent")}</Badge>;
}

function Scope({ budget: { service, route, consumer } }: { budget: CostBudget }) {
  const { t } = useI18n();
  const parts = [
    service && t("Service {name}", { name: service }),
    route && t("Route {name}", { name: route }),
    consumer && t("Consumer {name}", { name: consumer }),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : t("The whole workspace");
}

function Spent({ budget }: { budget: CostBudget }) {
  const { t, number } = useI18n();
  const money = useMoney();
  const { name, spent, currency, alert_at } = budget;
  const share = shareOf(budget);
  return (
    <div className="usage">
      <span>
        {t("{used} of {limit}", { used: money(spent, currency), limit: money(budget.budget, currency) })}
      </span>
      {/* Rounded down: 100% means that nothing is left. */}
      <span>{number(Math.floor(share * 100) / 100, { style: "percent" })}</span>
      <meter
        aria-label={t("Part of the budget {name} that is spent", { name })}
        value={Math.min(share, 1)}
        low={Math.min(alert_at, ALMOST_ALL)}
        high={ALMOST_ALL}
        optimum={0}
      />
    </div>
  );
}
