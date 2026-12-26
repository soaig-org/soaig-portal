import type { Cost } from "../api/types";
import { useI18n } from "../i18n";
import { ScrollTable } from "../ui/ScrollTable";
import { type CostGroup, GROUPINGS, type Grouping } from "./costs";
import { useMoney } from "./useMoney";

export const GROUPING_TITLES: Record<Grouping, string> = {
  consumer: "Consumer",
  service: "Service",
  route: "Route",
  workspace: "Workspace",
};

interface GroupTableProps {
  groups: CostGroup[];
  grouping: Grouping;
  /** Tells which workspace each name is in. */
  showsWorkspace: boolean;
  /** Key of the group whose detail is open. */
  open?: string;
  onOpen(key: string | undefined): void;
}

export function GroupTable({ groups, grouping, showsWorkspace, open, onOpen }: GroupTableProps) {
  const { t, number } = useI18n();
  const money = useMoney();
  return (
    <div className="table-scroll">
      <table>
        <caption>{t("Costs")}</caption>
        <thead>
          <tr>
            <th>{t(GROUPING_TITLES[grouping])}</th>
            {showsWorkspace && <th>{t("Workspace")}</th>}
            <th className="numeric">{t("Calls")}</th>
            <th className="numeric">{t("Part of the cost")}</th>
            <th className="numeric">{t("Cost")}</th>
          </tr>
        </thead>
        <tbody>
          {groups.map(({ key, name, workspace, calls, share, cost, currency }) => (
            <tr key={key}>
              <th scope="row">
                <button
                  type="button"
                  className="link"
                  aria-expanded={key === open}
                  onClick={() => onOpen(key === open ? undefined : key)}
                >
                  {name ?? t("Without consumer")}
                </button>
              </th>
              {showsWorkspace && <td>{workspace}</td>}
              <td className="numeric">{number(calls)}</td>
              <td className="numeric">{number(share, { style: "percent" })}</td>
              <td className="numeric">{money(cost, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Each route and each price of a group. */
export function DetailTable({ group, grouping }: { group: CostGroup; grouping: Grouping }) {
  const { t, number } = useI18n();
  const money = useMoney();
  // A route has one service, and the workspace is the one of the group.
  const columns = GROUPINGS.filter((column) => column !== grouping && column !== "workspace");
  const costs = [...group.costs].sort((a, b) => b.cost - a.cost);
  const name = group.name ?? t("Without consumer");
  const nameIn = (cost: Cost, column: Grouping) => cost[column] ?? t("Without consumer");
  return (
    <ScrollTable label={t("Detail of {name}", { name })}>
      <table>
        <caption>{t("Detail of {name}", { name })}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{t(GROUPING_TITLES[column])}</th>
            ))}
            <th className="numeric">{t("Price of a call")}</th>
            <th className="numeric">{t("Calls")}</th>
            <th className="numeric">{t("Cost")}</th>
          </tr>
        </thead>
        <tbody>
          {costs.map((cost) => (
            <tr key={JSON.stringify([cost.consumer, cost.service, cost.route, cost.price])}>
              {columns.map((column) => (
                <td key={column}>{nameIn(cost, column)}</td>
              ))}
              <td className="numeric">{money(cost.price, cost.currency)}</td>
              <td className="numeric">{number(cost.calls)}</td>
              <td className="numeric">{money(cost.cost, cost.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollTable>
  );
}
