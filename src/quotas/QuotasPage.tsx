import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import type { StoredObject, TokenBudget } from "../api/types";
import { Link, navigate } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { FirstItems } from "../ui/FirstItems";
import { PageHeader } from "../ui/PageHeader";
import { TextField } from "../ui/TextField";
import { useIsAllowed, useWorkspaces } from "../workspaces/WorkspacesProvider";
import { QuotaTable } from "./QuotaTable";
import { countConsumers, quotasOf, stateOf, TOKEN_BUDGET } from "./quotas";
import { useQuotas } from "./useQuotas";

const SHOWN = 20;

/** What the consumers used of the tokens that they may use. */
export function QuotasPage({ workspace }: { workspace?: string }) {
  const { t } = useI18n();
  const { mayEdit } = useAccount();
  const { workspaces = [], current } = useWorkspaces();
  const { budgets, plugins, error } = useQuotas();
  const visible = budgets && quotasOf(budgets, workspace);
  const target = workspace ?? current;
  const isAllowed = useIsAllowed(target, TOKEN_BUDGET);
  return (
    <>
      <PageHeader title={t("Token quotas")}>
        <select
          aria-label={t("Workspace")}
          value={workspace ?? ""}
          onChange={(e) => navigate({ page: "quotas", workspace: e.target.value })}
        >
          <option value="">{t("Every workspace")}</option>
          {workspaces.map(({ name }) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        {mayEdit(target) && isAllowed && (
          <Link
            to={{ page: "new", workspace: target, kind: "plugins", preset: { plugin: TOKEN_BUDGET } }}
            className="button primary"
          >
            {t("Set a quota")}
          </Link>
        )}
      </PageHeader>
      {error && <ErrorNotice error={error} />}
      {(!visible || !plugins) && !error && <Loading />}
      {visible && plugins && visible.length > 0 && (
        <Consumers budgets={visible} plugins={plugins} everyWorkspace={!workspace} />
      )}
      {visible?.length === 0 && plugins && (
        <Nothing isLimited={plugins.some((plugin) => !workspace || plugin.workspace === workspace)} />
      )}
    </>
  );
}

interface ConsumersProps {
  budgets: TokenBudget[];
  plugins: StoredObject[];
  everyWorkspace: boolean;
}

function Consumers({ budgets, plugins, everyWorkspace }: ConsumersProps) {
  const { t } = useI18n();
  const { gateways } = useFleet();
  const [search, setSearch] = useState("");
  const found = budgets.filter(({ consumer }) =>
    consumer.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const online = gateways?.items.filter(({ state }) => state !== "offline") ?? [];
  const countedApart = online.length > 1 && budgets.some(({ shared }) => !shared);
  return (
    <div className="quotas">
      <Summary budgets={budgets} />
      {budgets.length > SHOWN && (
        <TextField label={t("Search a consumer")} type="search" value={search} onChange={setSearch} />
      )}
      <FirstItems items={found} count={SHOWN}>
        {(shown) => <QuotaTable budgets={shown} plugins={plugins} everyWorkspace={everyWorkspace} />}
      </FirstItems>
      {found.length === 0 && <p>{t("No consumer matches this search.")}</p>}
      {countedApart && (
        <p className="hint">
          {t(
            "Some of these quotas are counted by each gateway alone: a consumer can use more than its limit. Turn on “shared” in the plugin to count together.",
          )}
        </p>
      )}
      <p className="hint">
        {t(
          "A consumer appears after its first call of the day or of the month. The gateways report every 10 seconds.",
        )}
      </p>
    </div>
  );
}

function Summary({ budgets }: { budgets: TokenBudget[] }) {
  const { t, number } = useI18n();
  const count = (state: string) => number(budgets.filter((budget) => stateOf(budget) === state).length);
  return (
    <section className="band lights">
      <dl className="figures">
        <div className="main-figure">
          <dt>{t("Quotas used up")}</dt>
          <dd>{count("used-up")}</dd>
        </div>
        <div>
          <dt>{t("Nearly used up")}</dt>
          <dd>{count("nearly")}</dd>
        </div>
        <div>
          <dt>{t("Consumers with a quota in use")}</dt>
          <dd>{number(countConsumers(budgets))}</dd>
        </div>
      </dl>
    </section>
  );
}

function Nothing({ isLimited }: { isLimited: boolean }) {
  const { t } = useI18n();
  return (
    <div className="empty">
      <h2>{isLimited ? t("No token used yet") : t("No quota on the models")}</h2>
      <p>
        {isLimited
          ? t(
              "A consumer appears after its first call of the day or of the month. The gateways report every 10 seconds.",
            )
          : t(
              "The plugin token-budget gives each consumer an amount of tokens by day or by month, and refuses its calls once it is used up.",
            )}
      </p>
    </div>
  );
}
