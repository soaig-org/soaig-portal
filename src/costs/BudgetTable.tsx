import type { CostBudget } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { Usage } from "../ui/Usage";
import { useMoney } from "./useMoney";

const shareOf = ({ spent, budget }: CostBudget) => spent / budget;

/** The closest to their end first. */
export const sortBudgets = (budgets: CostBudget[]) => budgets.toSorted((a, b) => shareOf(b) - shareOf(a));

interface BudgetTableProps {
  budgets: CostBudget[];
  /** Tells which workspace each budget is in. */
  showsWorkspace: boolean;
}

/** What is spent of each budget this month. */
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
            <th>{t("Calls covered")}</th>
            <th>{t("Spent")}</th>
            <th>{t("Once it is spent")}</th>
          </tr>
        </thead>
        <tbody>
          {budgets.map((budget) => (
            <tr key={`${budget.plugin_id}/${budget.each_consumer ? (budget.consumer ?? "") : "*"}`}>
              <th scope="row">
                <Link to={{ page: "edit", workspace: budget.workspace, kind: "plugins", name: budget.name }}>
                  {budget.name}
                </Link>{" "}
                <StateOfBudget budget={budget} />
              </th>
              {showsWorkspace && <td>{budget.workspace}</td>}
              <td>
                <Scope budget={budget} />
              </td>
              <td>
                <Spent budget={budget} />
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

function Scope({ budget: { service, route, consumer, each_consumer } }: { budget: CostBudget }) {
  const { t } = useI18n();
  const parts = [
    service && t("Service {name}", { name: service }),
    route && t("Route {name}", { name: route }),
    consumer && t("Consumer {name}", { name: consumer }),
    each_consumer && !consumer && t("Without consumer"),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : t("The whole workspace");
}

function Spent({ budget }: { budget: CostBudget }) {
  const { t } = useI18n();
  const money = useMoney();
  const { name, spent, currency, alert_at } = budget;
  return (
    <Usage
      text={t("{used} of {limit}", { used: money(spent, currency), limit: money(budget.budget, currency) })}
      label={t("Part of the budget {name} that is spent", { name })}
      share={shareOf(budget)}
      warnsAt={alert_at}
    />
  );
}
