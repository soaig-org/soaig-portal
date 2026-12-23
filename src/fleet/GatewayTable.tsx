import type { Gateway } from "../api/types";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { Icon } from "../ui/Icon";
import logo from "../ui/soaig-logo-dark.svg";
import { StateBadge } from "./StateBadge";
import { isSaturated } from "./saturation";
import type { Rate } from "./traffic";

interface GatewayTableProps {
  gateways: Gateway[];
  rates: Record<string, Rate>;
  /** Version of the configuration that every gateway should run. */
  version: number;
}

/** The gateways, by cluster as soon as there is one. */
export function GatewayTable({ gateways, rates, version }: GatewayTableProps) {
  const { t } = useI18n();
  const clusters = Map.groupBy(gateways, ({ cluster }) => cluster || undefined);
  const flat = clusters.size === 1 && clusters.has(undefined);
  return (
    <div className="table-scroll">
      <table>
        <caption>{t("Gateways")}</caption>
        <thead>
          <tr>
            <th>{t("Name")}</th>
            <th>{t("State")}</th>
            <th className="numeric">{t("Configuration")}</th>
            <th>{t("Version of Soaig")}</th>
            <th className="numeric">{t("Requests per second")}</th>
            <th className="numeric">{t("Connections")}</th>
          </tr>
        </thead>
        {[...clusters].sort(byName).map(([cluster, members]) => (
          <tbody key={cluster ?? ""}>
            {!flat && <ClusterRow cluster={cluster} gateways={members} rates={rates} />}
            {members.map((gateway) => (
              <GatewayRow key={gateway.name} gateway={gateway} rate={rates[gateway.name]} version={version} />
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

/** The gateways without cluster come last. */
function byName([a]: [string | undefined, unknown], [b]: [string | undefined, unknown]): number {
  if (a === undefined || b === undefined) return a === b ? 0 : a === undefined ? 1 : -1;
  return a.localeCompare(b);
}

interface ClusterRowProps extends Pick<GatewayTableProps, "gateways" | "rates"> {
  cluster?: string;
}

function ClusterRow({ cluster, gateways, rates }: ClusterRowProps) {
  const { t, number } = useI18n();
  const online = gateways.filter(({ state }) => state !== "offline");
  const known = gateways.flatMap(({ name }) => rates[name] ?? []);
  const requests = known.reduce((sum, { total }) => sum + total, 0);
  const connections = online.reduce((sum, { status }) => sum + (status?.connections_active ?? 0), 0);
  return (
    <tr className="cluster">
      <th scope="rowgroup">
        <Icon name="clusters" />{" "}
        {cluster ? <Link to={{ page: "cluster", name: cluster }}>{cluster}</Link> : t("Without cluster")}
      </th>
      <td colSpan={3}>{t("Online: {online}/{total}", { online: online.length, total: gateways.length })}</td>
      <td className="numeric">{known.length > 0 ? number(requests, { maximumFractionDigits: 1 }) : "–"}</td>
      <td className="numeric">{number(connections)}</td>
    </tr>
  );
}

interface GatewayRowProps {
  gateway: Gateway;
  rate?: Rate;
  version: number;
}

function GatewayRow({ gateway, rate, version }: GatewayRowProps) {
  const { t, number } = useI18n();
  return (
    <tr>
      <th scope="row">
        <Link to={{ page: "gateway", name: gateway.name }} className="gateway-node">
          <img src={logo} alt="" /> {gateway.name}
        </Link>
      </th>
      <td>
        <StateBadge
          state={gateway.state}
          refused={Boolean(gateway.last_error)}
          lastSeenAt={gateway.last_seen_at}
        />{" "}
        {isSaturated(gateway) && <Badge tone="warning">{t("Saturated")}</Badge>}
      </td>
      <td className="numeric">
        {t("version {version}", { version: gateway.snapshot_version })}
        {gateway.snapshot_version !== version && ` / ${version}`}
      </td>
      <td>
        {gateway.agent_version || "–"}{" "}
        {gateway.upgrade_needed && <Badge tone="warning">{t("To upgrade")}</Badge>}
      </td>
      <td className="numeric">{rate ? number(rate.total, { maximumFractionDigits: 1 }) : "–"}</td>
      <td className="numeric">
        {gateway.state === "offline" ? "–" : number(gateway.status?.connections_active ?? 0)}
      </td>
    </tr>
  );
}
