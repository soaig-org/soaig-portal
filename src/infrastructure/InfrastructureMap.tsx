import { type CSSProperties, type ReactNode, useState } from "react";
import type { ConsumerActivity } from "../api/types";
import { Link, type Route } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { StateBadge } from "../fleet/StateBadge";
import { useI18n } from "../i18n";
import { Icon } from "../ui/Icon";
import logo from "../ui/soaig-logo-dark.svg";
import { COLUMNS, consumerId, type Layout, type Placed, serviceId, WIDTH } from "./layout";
import { ServiceBadge } from "./ServiceBadge";

const rem = (size: number) => `${size / 16}rem`;

const at = ({ x, width }: { x: number; width: number }, y: number, height?: number): CSSProperties => ({
  left: rem(x),
  width: rem(width),
  top: rem(y),
  ...(height && { height: rem(height) }),
});

/** Draws the layout. The curves repeat what the texts say, so that nobody needs to see them. */
export function InfrastructureMap({ layout }: { layout: Layout }) {
  const { t } = useI18n();
  // What the mouse or the keyboard points at: its connections stand out.
  const [active, setActive] = useState<string>();
  const { controlPlane, clusters, workspaces, consumers, consumersY, height } = layout;

  const link = (id: string, to: Route, children: ReactNode, title?: string) => (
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
          {clusters.map(({ id, group: { name }, rows, y, height }) => (
            <section key={id} className="map-group" style={at(COLUMNS.clusters, y, height)}>
              <h3>
                <Icon name="clusters" />
                {name ? link(id, { page: "cluster", name }, name) : <span>{t("Without cluster")}</span>}
              </h3>
              <Rows rows={rows} empty={t("No gateway connected")} others={{ page: "fleet", cluster: name }}>
                {(gateway) => (
                  <li key={gateway.name}>
                    {link(
                      id,
                      { page: "gateway", name: gateway.name },
                      shortName(gateway.name, name),
                      gateway.name,
                    )}
                    <StateBadge state={gateway.state} refused={Boolean(gateway.last_error)} />
                  </li>
                )}
              </Rows>
            </section>
          ))}
          {workspaces.map(({ id, group: { name: workspace }, rows, y, height }) => {
            const services: Route = { page: "list", workspace, kind: "services" };
            return (
              <section key={id} className="map-group" style={at(COLUMNS.workspaces, y, height)}>
                <h3>
                  <Icon name="workspaces" />
                  {link(id, services, workspace)}
                </h3>
                <Rows rows={rows} empty={t("No service")} others={services}>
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
          })}
          <div className="map-consumers" style={at(COLUMNS.consumers, consumersY)}>
            <Rows rows={consumers} empty={t("None for 5 minutes")}>
              {(consumer) => (
                <li key={consumerId(consumer.workspace, consumer.name)}>
                  <Icon name="consumers" />
                  <ConsumerLink consumer={consumer} link={link} />
                </li>
              )}
            </Rows>
          </div>
        </div>
      </div>
    </div>
  );
}

/** In its cluster, a gateway only needs its identifier. */
const shortName = (name: string, cluster?: string) =>
  cluster && name.startsWith(`${cluster}.`) ? name.slice(cluster.length + 1) : name;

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

function Connections({ layout: { connections, height }, active }: { layout: Layout; active?: string }) {
  const touches = ({ from, to }: { from: string; to: string }) => active === from || active === to;
  const pointing = connections.some(touches);
  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} aria-hidden="true">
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
  empty: string;
  /** Page that lists the rows that are not shown, if any. */
  others?: Route;
  children(row: R): ReactNode;
}

function Rows<R>({ rows, empty, others, children }: RowsProps<R>) {
  const { t, number } = useI18n();
  if (rows.items.length === 0) return <p>{empty}</p>;
  const more = t("{count} more", { count: number(rows.others) });
  return (
    <ul>
      {rows.items.map(children)}
      {rows.others > 0 && <li>{others ? <Link to={others}>{more}</Link> : more}</li>}
    </ul>
  );
}

interface ConsumerLinkProps {
  consumer: ConsumerActivity;
  link(id: string, to: Route, children: ReactNode, title?: string): ReactNode;
}

function ConsumerLink({ consumer: { workspace, name, services, last_seen_at }, link }: ConsumerLinkProps) {
  const { t, ago } = useI18n();
  const uses = t("{name} used {services}, {ago}", {
    name,
    services: services.join(", "),
    ago: ago(last_seen_at),
  });
  return link(consumerId(workspace, name), { page: "edit", workspace, kind: "consumers", name }, name, uses);
}
