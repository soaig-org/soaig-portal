import type { Gateway } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import logo from "../ui/soaig-logo-dark.svg";
import { useFleet } from "./FleetProvider";
import { StateBadge } from "./StateBadge";
import { TrafficChart } from "./TrafficChart";
import type { Rate } from "./traffic";

export function FleetPage() {
  const { t } = useI18n();
  const { gateways, traffic, error } = useFleet();
  const rates = traffic.points.at(-1)?.gateways ?? {};

  return (
    <>
      <PageHeader title={t("Fleet")} />
      {error && <ErrorNotice error={error} />}
      {!gateways && !error && <Loading />}
      {gateways && gateways.items.length === 0 && <NoGateway />}
      {gateways && gateways.items.length > 0 && (
        <>
          <section className="band lights">
            <Figures gateways={gateways.items} rate={traffic.points.at(-1)?.fleet} />
            <TrafficChart points={traffic.points.map(({ at, fleet }) => ({ at, ...fleet }))} />
          </section>
          <GatewayTable gateways={gateways.items} rates={rates} version={gateways.snapshot_version} />
        </>
      )}
    </>
  );
}

function NoGateway() {
  const { t } = useI18n();
  return (
    <div className="empty">
      <h2>{t("No gateway yet")}</h2>
      <p>{t("A gateway appears here as soon as it connects to this control plane.")}</p>
      <a className="button" href="https://soaig.org/getting-started/" target="_blank" rel="noreferrer">
        {t("Connect a gateway")}
      </a>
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

interface GatewayTableProps {
  gateways: Gateway[];
  rates: Record<string, Rate>;
  /** Version that every gateway should run. */
  version: number;
}

function GatewayTable({ gateways, rates, version }: GatewayTableProps) {
  const { t, number, ago } = useI18n();
  return (
    <div className="table-scroll">
      <table>
        <caption>{t("Gateways")}</caption>
        <thead>
          <tr>
            <th>{t("Name")}</th>
            <th>{t("State")}</th>
            <th className="numeric">{t("Configuration")}</th>
            <th className="numeric">{t("Requests per second")}</th>
            <th className="numeric">{t("Connections")}</th>
            <th>{t("Last report")}</th>
          </tr>
        </thead>
        <tbody>
          {gateways.map((gateway) => {
            const rate = rates[gateway.name];
            return (
              <tr key={gateway.name}>
                <th scope="row">
                  <Link to={{ page: "gateway", name: gateway.name }} className="gateway-node">
                    <img src={logo} alt="" /> {gateway.name}
                  </Link>
                </th>
                <td>
                  <StateBadge state={gateway.state} refused={Boolean(gateway.last_error)} />
                </td>
                <td className="numeric">
                  {t("version {version}", { version: gateway.snapshot_version })}
                  {gateway.snapshot_version !== version && ` / ${version}`}
                </td>
                <td className="numeric">{rate ? number(rate.total, { maximumFractionDigits: 1 }) : "–"}</td>
                <td className="numeric">{number(gateway.status?.connections_active ?? 0)}</td>
                <td>{ago(gateway.last_seen_at)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
