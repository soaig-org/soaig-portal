import { useAccount } from "../account/AccountProvider";
import type { Gateway } from "../api/types";
import { Link, navigate } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";
import { Tabs } from "../ui/Tabs";
import { WorkspaceOverviews } from "../workspaces/WorkspaceOverviews";
import { CountryTraffic } from "./CountryTraffic";
import { useFleet } from "./FleetProvider";
import { GatewayTable } from "./GatewayTable";
import { LiveRequests } from "./LiveRequests";
import { TrafficChart } from "./TrafficChart";
import { type Rate, rateOf } from "./traffic";
import { countToUpgrade, UpgradeNotice } from "./UpgradeNotice";

const LIVE = "requests";

export function FleetPage({ cluster, tab }: { cluster?: string; tab?: string }) {
  const { t } = useI18n();
  const { administrator } = useAccount();
  const { gateways, traffic, error } = useFleet();
  const points = traffic.points.map((point) => ({ at: point.at, ...rateOf(point, cluster) }));
  const rates = traffic.points.at(-1)?.gateways ?? {};
  const items = gateways?.items.filter((gateway) => !cluster || gateway.cluster === cluster);
  const toUpgrade = countToUpgrade(items ?? []);

  return (
    <>
      <PageHeader title={t("Fleet")}>
        <ClusterSelect gateways={gateways?.items ?? []} cluster={cluster} tab={tab} />
        {administrator && (
          <Link to={{ page: "new-gateway" }} className="button primary">
            <Icon name="plus" /> {t("Add a gateway")}
          </Link>
        )}
      </PageHeader>
      {error && <ErrorNotice error={error} />}
      {!gateways && !error && <Loading />}
      {items?.length === 0 && <NoGateway />}
      {gateways && items && items.length > 0 && (
        <>
          <Tabs
            tabs={[
              { label: t("Overview"), to: { page: "fleet", cluster }, isCurrent: tab !== LIVE },
              {
                label: t("Live requests"),
                to: { page: "fleet", cluster, tab: LIVE },
                isCurrent: tab === LIVE,
              },
            ]}
          />
          {toUpgrade > 0 && (
            <UpgradeNotice
              title={t("Gateways to upgrade: {count}", { count: toUpgrade })}
              version={gateways.control_plane_version}
            />
          )}
          {tab === LIVE ? (
            <LiveRequests cluster={cluster} />
          ) : (
            <>
              <section className="band lights">
                <Figures gateways={items} rate={points.at(-1)} />
                <TrafficChart points={points} />
              </section>
              <WorkspaceOverviews cluster={cluster} />
              <GatewayTable gateways={items} rates={rates} version={gateways.snapshot_version} />
              <CountryTraffic cluster={cluster} />
            </>
          )}
        </>
      )}
    </>
  );
}

interface ClusterSelectProps {
  gateways: Gateway[];
  cluster?: string;
  tab?: string;
}

/** Appears with the first cluster: most fleets have none. */
function ClusterSelect({ gateways, cluster, tab }: ClusterSelectProps) {
  const { t } = useI18n();
  const names = new Set([cluster, ...gateways.map((gateway) => gateway.cluster)].filter(Boolean));
  if (names.size === 0) return null;
  return (
    <select
      aria-label={t("Cluster")}
      value={cluster ?? ""}
      onChange={(e) => navigate({ page: "fleet", cluster: e.target.value, tab })}
    >
      <option value="">{t("Every cluster")}</option>
      {[...names].map((name) => (
        <option key={name}>{name}</option>
      ))}
    </select>
  );
}

function NoGateway() {
  const { t } = useI18n();
  return (
    <div className="empty">
      <h2>{t("No gateway yet")}</h2>
      <p>{t("A gateway appears here as soon as it connects to this control plane.")}</p>
    </div>
  );
}

function Figures({ gateways, rate }: { gateways: Gateway[]; rate?: Rate }) {
  const { t, number } = useI18n();
  const online = gateways.filter(({ state }) => state !== "offline");
  const connections = online.reduce((total, { status }) => total + (status?.connections_active ?? 0), 0);
  const errors = rate && (rate.total > 0 ? rate.errors / rate.total : 0);
  return (
    <dl className="figures">
      <div className="main-figure">
        <dt>{t("Requests per second")}</dt>
        <dd>{rate ? number(rate.total, { maximumFractionDigits: rate.total < 10 ? 1 : 0 }) : "–"}</dd>
      </div>
      <div>
        <dt>{t("Errors 5xx")}</dt>
        <dd>{errors === undefined ? "–" : number(errors, { style: "percent", maximumFractionDigits: 2 })}</dd>
      </div>
      <div>
        <dt>{t("Open connections")}</dt>
        <dd>{number(connections)}</dd>
      </div>
      <div>
        <dt>{t("Gateways online")}</dt>
        <dd>
          {online.length}
          <small>/{gateways.length}</small>
        </dd>
      </div>
    </dl>
  );
}
