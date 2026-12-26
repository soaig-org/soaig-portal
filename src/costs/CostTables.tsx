import type { Cost } from "../api/types";
import { useI18n } from "../i18n";
import { ScrollTable } from "../ui/ScrollTable";
import { type CostGroup, GROUPINGS, type Grouping, type ModelCost } from "./costs";
import { useMoney } from "./useMoney";

export const GROUPING_TITLES: Record<Grouping, string> = {
  consumer: "Consumer",
  service: "Service",
  route: "Route",
  workspace: "Workspace",
};

const TOKEN_TITLES: Record<NonNullable<Cost["token_type"]>, string> = {
  input: "Input tokens",
  cached_input: "Input tokens from the cache",
  cache_write: "Input tokens written to the cache",
  output: "Output tokens",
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

/** What each model consumed. */
export function ModelTable({ models, showsWorkspace }: { models: ModelCost[]; showsWorkspace: boolean }) {
  const { t, number } = useI18n();
  const money = useMoney();
  return (
    <ScrollTable label={t("Models")}>
      <table>
        <caption>{t("Models")}</caption>
        <thead>
          <tr>
            <th>{t("Model")}</th>
            <th>{t("Provider")}</th>
            {showsWorkspace && <th>{t("Workspace")}</th>}
            <th className="numeric">{t("Input tokens")}</th>
            <th className="numeric">{t("Output tokens")}</th>
            <th className="numeric">{t("Cost")}</th>
          </tr>
        </thead>
        <tbody>
          {models.map(({ key, model, provider, workspace, input, output, cost, currency }) => (
            <tr key={key}>
              <th scope="row">{model ?? t("Other models")}</th>
              <td>{provider}</td>
              {showsWorkspace && <td>{workspace}</td>}
              <td className="numeric">{number(input)}</td>
              <td className="numeric">{number(output)}</td>
              <td className="numeric">{money(cost, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollTable>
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
            <th>{t("Counted")}</th>
            <th className="numeric">{t("Price")}</th>
            <th className="numeric">{t("Quantity")}</th>
            <th className="numeric">{t("Cost")}</th>
          </tr>
        </thead>
        <tbody>
          {costs.map((cost) => (
            <tr key={JSON.stringify({ ...cost, calls: 0, tokens: 0, cost: 0 })}>
              {columns.map((column) => (
                <td key={column}>{nameIn(cost, column)}</td>
              ))}
              <td>
                <Counted cost={cost} />
              </td>
              <td className="numeric">
                {cost.token_type
                  ? t("{price} per million", { price: money(cost.price, cost.currency) })
                  : money(cost.price, cost.currency)}
              </td>
              <td className="numeric">{number(cost.tokens ?? cost.calls)}</td>
              <td className="numeric">{money(cost.cost, cost.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollTable>
  );
}

/** What a line of costs counts: calls, or one kind of the tokens of a model. */
function Counted({ cost: { token_type, model } }: { cost: Cost }) {
  const { t } = useI18n();
  if (!token_type) return t("Calls");
  return `${t(TOKEN_TITLES[token_type])}, ${model ?? t("Other models")}`;
}
