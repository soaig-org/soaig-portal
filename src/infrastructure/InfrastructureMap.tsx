import { type CSSProperties, type ReactNode, useState } from "react";
import { Link, type Route } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { StateBadge } from "../fleet/StateBadge";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { Icon } from "../ui/Icon";
import logo from "../ui/soaig-logo-dark.svg";
import {
  COLUMNS,
  type ConsumerRow,
  isFailing,
  isOffline,
  type Layout,
  type Placed,
  serviceId,
  WIDTH,
} from "./layout";
import { ServiceBadge } from "./ServiceBadge";

const rem = (size: number) => `${size / 16}rem`;

const at = ({ x, width }: { x: number; width: number }, y: number, height?: number): CSSProperties => ({
  left: rem(x),
  width: rem(width),
  top: rem(y),
  ...(height && { height: rem(height) }),
});

/** Link to an element of the map, whose connections stand out while it is pointed at. */
type LinkTo = (id: string, to: Route, children: ReactNode, title?: string) => ReactNode;

/** Draws the layout. The curves repeat what the texts say, so that nobody needs to see them. */
export function InfrastructureMap({ layout }: { layout: Layout }) {
  const { t } = useI18n();
  const [active, setActive] = useState<string>();
  const { controlPlane, clusters, workspaces, consumers, height } = layout;

  const link: LinkTo = (id, to, children, title) => (
    <Link
      to={to}
      title={title}
      onMouseEnter={() => setActive(id)}
      onMouseLeave={() => setActive(undefined)}
      onFocus={() => setActive(id)}
      onBlur={() => setActive(undefined)}
    >
      {children}
    </Link>
  );

  return (
    <div className="map-band lights">
      <div className="map-scroll">
        <div className="map-titles" style={{ width: rem(WIDTH) }}>
          <h2 style={at(COLUMNS.controlPlane, 0)}>{t("Control plane")}</h2>
          <h2 style={at(COLUMNS.clusters, 0)}>{t("Clusters and gateways")}</h2>
          <h2 style={at(COLUMNS.workspaces, 0)}>{t("Workspaces and services")}</h2>
          <h2 style={at(COLUMNS.consumers, 0)}>{t("Active consumers")}</h2>
        </div>
        <div className="map" style={{ width: rem(WIDTH), height: rem(height) }}>
          <Connections layout={layout} active={active} />
          <ControlPlane style={at(COLUMNS.controlPlane, controlPlane.y, controlPlane.height)} />
          {clusters.groups.map((cluster) => (
            <ClusterBox key={cluster.id} cluster={cluster} link={link} />
          ))}
          <Others column="clusters" place={clusters} to={{ page: "clusters" }} />
          {workspaces.groups.map((workspace) => (
            <WorkspaceBox key={workspace.id} workspace={workspace} link={link} />
          ))}
          <Others column="workspaces" place={workspaces} to={{ page: "workspaces" }} />
          {consumers.rows.map((row) => (
            <Consumers key={row.id} row={row} link={link} />
          ))}
          {consumers.rows.length === 0 && (
            <p style={at(COLUMNS.consumers, height / 2 - 18)}>{t("None for 5 minutes")}</p>
          )}
          <Others column="consumers" place={consumers} />
        </div>
      </div>
    </div>
  );
}

function ControlPlane({ style }: { style: CSSProperties }) {
  const { t } = useI18n();
  const { gateways, error } = useFleet();
  return (
    <div className="map-control-plane" style={style}>
      <img src={logo} alt="" />
      <span>
        {error ? t("No answer") : t("version {version}", { version: gateways?.snapshot_version ?? "–" })}
      </span>
    </div>
  );
}

function ClusterBox({ cluster, link }: { cluster: Layout["clusters"]["groups"][number]; link: LinkTo }) {
  const { t } = useI18n();
  const { id, group, rows, level, y, height, problems, total } = cluster;
  const { name, workspaces } = group;
  return (
    <section className="map-group" data-level={level} style={at(COLUMNS.clusters, y, height)}>
      <h3>
        <Icon name="clusters" />
        {name ? link(id, { page: "cluster", name }, name, name) : <span>{t("Without cluster")}</span>}
        <Summary
          group={cluster}
          count={t("Gateways: {count}", { count: total })}
          critical={problems.some(isOffline)}
        />
      </h3>
      <span className="visually-hidden">
        {name
          ? t("Workspaces served: {names}", { names: workspaces.join(", ") || t("None") })
          : t("Serves every workspace")}
      </span>
      <Rows
        rows={rows}
        empty={level === "details" && t("No gateway connected")}
        others={{ page: "fleet", cluster: name }}
      >
        {(gateway) => (
          <li key={gateway.name}>
            {link(id, { page: "gateway", name: gateway.name }, shortName(gateway.name, name), gateway.name)}
            <StateBadge state={gateway.state} refused={Boolean(gateway.last_error)} />
          </li>
        )}
      </Rows>
    </section>
  );
}

/** In its cluster, a gateway only needs its identifier. */
const shortName = (name: string, cluster?: string) =>
  cluster && name.startsWith(`${cluster}.`) ? name.slice(cluster.length + 1) : name;

function WorkspaceBox({
  workspace: placed,
  link,
}: {
  workspace: Layout["workspaces"]["groups"][number];
  link: LinkTo;
}) {
  const { t } = useI18n();
  const { id, group, rows, level, y, height, problems, total } = placed;
  const workspace = group.name;
  const services: Route = { page: "list", workspace, kind: "services" };
  // When the map is dense, a workspace opens its own map.
  const to: Route = level === "details" ? services : { page: "infrastructure", workspace };
  return (
    <section className="map-group" data-level={level} style={at(COLUMNS.workspaces, y, height)}>
      <h3>
        <Icon name="workspaces" />
        {link(id, to, workspace, workspace)}
        <Summary
          group={placed}
          count={t("Services: {count}", { count: total })}
          critical={problems.some(isFailing)}
        />
      </h3>
      <Rows
        rows={rows}
        empty={level === "details" && t("No service")}
        others={level === "details" ? services : to}
      >
        {({ name, activity }) => (
          <li key={name}>
            {link(
              serviceId(workspace, name),
              { page: "edit", workspace, kind: "services", name },
              name,
              name,
            )}
            <ServiceBadge activity={activity} />
          </li>
        )}
      </Rows>
    </section>
  );
}

interface SummaryProps {
  group: Placed<unknown, unknown>;
  count: string;
  critical: boolean;
}

/** Stands for the rows that a dense map does not show. */
function Summary({ group: { level, problems, total }, count, critical }: SummaryProps) {
  const { t } = useI18n();
  if (level === "details") return null;
  if (level === "problems" || problems.length === 0) return <small>{count}</small>;
  return (
    <Badge tone={critical ? "critical" : "warning"}>
      {t("Problems: {count}/{total}", { count: problems.length, total })}
    </Badge>
  );
}

function Consumers({ row: { id, workspace, consumers, y }, link }: { row: ConsumerRow; link: LinkTo }) {
  const { t, ago } = useI18n();
  const uses = consumers
    .slice(0, 10)
    .map(({ name, services, last_seen_at }) =>
      t("{name} used {services}, {ago}", { name, services: services.join(", "), ago: ago(last_seen_at) }),
    );
  const [only] = consumers;
  const to: Route =
    only && consumers.length === 1
      ? { page: "edit", workspace, kind: "consumers", name: only.name }
      : { page: "list", workspace, kind: "consumers" };
  const label = consumers.length === 1 ? only?.name : t("Consumers: {count}", { count: consumers.length });
  return (
    <div className="map-consumer" style={at(COLUMNS.consumers, y)}>
      <Icon name="consumers" />
      {link(id, to, label, uses.join("\n"))}
    </div>
  );
}

interface OthersProps {
  column: keyof typeof COLUMNS;
  place: { others: number; bottom: number };
  to?: Route;
}

/** Says how many elements a column does not show. */
function Others({ column, place: { others, bottom }, to }: OthersProps) {
  const { t, number } = useI18n();
  if (others === 0) return null;
  const more = t("{count} more", { count: number(others) });
  return <p style={at(COLUMNS[column], bottom - 36)}>{to ? <Link to={to}>{more}</Link> : more}</p>;
}

/** Above this number, the curves step back behind the texts. */
const CROWD = 60;

function Connections({ layout: { connections, height }, active }: { layout: Layout; active?: string }) {
  const touches = ({ from, to }: { from: string; to: string }) => active === from || active === to;
  const pointing = connections.some(touches);
  return (
    <svg data-crowded={connections.length > CROWD} viewBox={`0 0 ${WIDTH} ${height}`} aria-hidden="true">
      {connections.map((connection) => (
        <path
          key={`${connection.from} ${connection.to}`}
          d={connection.path}
          className={connection.tone}
          data-faded={pointing && !touches(connection)}
          data-strong={touches(connection)}
        />
      ))}
    </svg>
  );
}

interface RowsProps<R> {
  rows: Placed<unknown, R>["rows"];
  /** Said of an empty list, if anything. */
  empty: string | false;
  /** Page that lists the rows that are not shown. */
  others: Route;
  children(row: R): ReactNode;
}

function Rows<R>({ rows, empty, others, children }: RowsProps<R>) {
  const { t, number } = useI18n();
  if (rows.items.length === 0) return empty && <p>{empty}</p>;
  return (
    <ul>
      {rows.items.map(children)}
      {rows.others > 0 && (
        <li>
          <Link to={others}>{t("{count} more", { count: number(rows.others) })}</Link>
        </li>
      )}
    </ul>
  );
}
