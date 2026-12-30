import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { Cost, Costs } from "../api/types";
import { Link, navigate } from "../app/router";
import { useI18n } from "../i18n";
import { TurnOnPlugin } from "../plugins/TurnOnPlugin";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { FirstItems } from "../ui/FirstItems";
import { PageHeader } from "../ui/PageHeader";
import { useSubmit } from "../ui/useSubmit";
import { WorkspaceFilter } from "../workspaces/WorkspaceFilter";
import { useIsAllowed, useWorkspaces } from "../workspaces/WorkspacesProvider";
import { BudgetTable, sortBudgets } from "./BudgetTable";
import { DetailTable, GROUPING_TITLES, GroupTable, ModelTable } from "./CostTables";
import {
  GROUPINGS,
  type Grouping,
  groupCosts,
  groupModels,
  monthAfter,
  PRICING,
  paceOf,
  totalsOf,
} from "./costs";
import { useCostBudgets, useCosts } from "./useCosts";
import { useMoney } from "./useMoney";

const SHOWN = 20;

/** What the calls of a month cost, for those that have a price. */
export function CostsPage({ workspace, month }: { workspace?: string; month?: string }) {
  const { t, month: nameOf } = useI18n();
  const { data: costs, error } = useCosts(month, workspace);
  const shown = costs?.month ?? month;
  const months = [...new Set([...(shown ? [shown] : []), ...(costs?.months ?? [])])].sort().reverse();
  return (
    <>
      <PageHeader title={t("Costs")}>
        <select
          aria-label={t("Month")}
          value={shown ?? ""}
          onChange={(e) => navigate({ page: "costs", workspace, month: e.target.value })}
        >
          {months.map((name) => (
            <option key={name} value={name}>
              {nameOf(name)}
            </option>
          ))}
        </select>
        <WorkspaceFilter
          value={workspace}
          onChange={(name) => navigate({ page: "costs", workspace: name, month })}
        />
        {costs && costs.items.length > 0 && <Export month={costs.month} workspace={workspace} />}
      </PageHeader>
      {error && <ErrorNotice error={error} />}
      {!costs && !error && <Loading />}
      {costs && <Budgets month={costs.month} workspace={workspace} />}
      {costs && costs.items.length > 0 && <Month costs={costs} workspace={workspace} />}
      {costs?.items.length === 0 && <Nothing workspace={workspace} hasCosts={costs.months.length > 0} />}
    </>
  );
}

/** Budgets only have a present: another month does not show them. */
function Budgets({ month, workspace }: { month: string; workspace?: string }) {
  const { t, date } = useI18n();
  const { data: budgets, error } = useCostBudgets(workspace);
  if (error) return <ErrorNotice error={error} />;
  if (!budgets || budgets.month !== month || budgets.items.length === 0) return null;
  const workspaces = new Set(budgets.items.map((budget) => budget.workspace));
  return (
    <section className="budgets">
      <FirstItems items={sortBudgets(budgets.items)} count={SHOWN}>
        {(shown) => <BudgetTable budgets={shown} showsWorkspace={workspaces.size > 1} />}
      </FirstItems>
      <p className="hint">
        {t("The budgets start again on {date}. To let the calls pass before, raise the budget.", {
          date: date(budgets.resets_at),
        })}
      </p>
    </section>
  );
}

function Export({ month, workspace }: { month: string; workspace?: string }) {
  const { t } = useI18n();
  const api = useApi();
  const { onSubmit, busy, error } = useSubmit(async () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await api.costsFile({ month, workspace }));
    link.download = `costs-${month}${workspace ? `-${workspace}` : ""}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  });
  return (
    <form onSubmit={onSubmit}>
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Export as CSV")}
      </button>
      {error && <ErrorNotice error={error} />}
    </form>
  );
}

function Month({ costs, workspace }: { costs: Costs; workspace?: string }) {
  const { t } = useI18n();
  const [grouping, setGrouping] = useState<Grouping>("consumer");
  const [open, setOpen] = useState<string>();
  const groups = groupCosts(costs.items, grouping);
  const models = groupModels(costs.items);
  const workspaces = new Set(costs.items.map((cost) => cost.workspace));
  const opened = groups.find(({ key }) => key === open);
  return (
    <div className="costs">
      <Summary costs={costs} workspace={workspace} />
      <div className="field">
        <label htmlFor="grouping">{t("Group by")}</label>
        <select id="grouping" value={grouping} onChange={(e) => setGrouping(e.target.value as Grouping)}>
          {GROUPINGS.map((name) => (
            <option key={name} value={name}>
              {t(GROUPING_TITLES[name])}
            </option>
          ))}
        </select>
      </div>
      <FirstItems items={groups} count={SHOWN}>
        {(shown) => (
          <GroupTable
            groups={shown}
            grouping={grouping}
            showsWorkspace={workspaces.size > 1 && grouping !== "workspace"}
            open={open}
            onOpen={setOpen}
          />
        )}
      </FirstItems>
      {opened && <DetailTable group={opened} grouping={grouping} />}
      {models.length > 0 && (
        <FirstItems items={models} count={SHOWN}>
          {(shown) => <ModelTable models={shown} showsWorkspace={workspaces.size > 1} />}
        </FirstItems>
      )}
      <p className="hint">
        {t(
          "A call counts when the service received it and did not fail with a 5xx error. Months are in UTC. The gateways report every 10 seconds.",
        )}
      </p>
    </div>
  );
}

function Summary({ costs, workspace }: { costs: Costs; workspace?: string }) {
  const { t, number } = useI18n();
  const before = monthAfter(costs.month, -1);
  const pace = paceOf(costs.month, Date.now());
  return (
    <section className="band lights">
      <dl className="figures">
        <div className="main-figure">
          <dt>{pace ? t("Since the start of the month") : t("Whole month")}</dt>
          <Amounts costs={costs.items} />
        </div>
        {pace && (
          <div>
            <dt>{t("End of the month, at this pace")}</dt>
            <Amounts costs={costs.items} times={pace} />
          </div>
        )}
        {costs.months.includes(before) && <MonthBefore month={before} workspace={workspace} />}
        <div>
          <dt>{t("Calls counted")}</dt>
          <dd>{number(costs.items.reduce((sum, { calls }) => sum + calls, 0))}</dd>
        </div>
      </dl>
    </section>
  );
}

function MonthBefore({ month, workspace }: { month: string; workspace?: string }) {
  const { t } = useI18n();
  const { data } = useCosts(month, workspace);
  return (
    <div>
      <dt>{t("Month before")}</dt>
      {data ? <Amounts costs={data.items} /> : <dd>…</dd>}
    </div>
  );
}

/** One amount for each currency. */
function Amounts({ costs, times = 1 }: { costs: Cost[]; times?: number }) {
  const money = useMoney();
  return totalsOf(costs).map(({ currency, cost }) => <dd key={currency}>{money(cost * times, currency)}</dd>);
}

function Nothing({ workspace, hasCosts }: { workspace?: string; hasCosts: boolean }) {
  const { t } = useI18n();
  const { mayEdit } = useAccount();
  const { current } = useWorkspaces();
  const target = workspace ?? current;
  const isAllowed = useIsAllowed(target, PRICING);
  return (
    <div className="empty">
      <h2>{hasCosts ? t("No cost this month") : t("No call has a price yet")}</h2>
      <p>
        {t(
          "The plugin pricing gives a price to the calls and to the tokens of the models. The costs appear with the first call.",
        )}
      </p>
      {mayEdit(target) && isAllowed && (
        <TurnOnPlugin plugin={PRICING}>
          <Link
            to={{ page: "new", workspace: target, kind: "plugins", preset: { plugin: PRICING } }}
            className="button primary"
          >
            {t("Set a price")}
          </Link>
        </TurnOnPlugin>
      )}
    </div>
  );
}
