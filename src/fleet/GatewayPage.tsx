import { type ReactNode, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { Gateway, GatewayStatus } from "../api/types";
import { navigate } from "../app/router";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useToast } from "../ui/Toast";
import { useFleet } from "./FleetProvider";
import { StateBadge } from "./StateBadge";
import { isSaturated } from "./saturation";
import { TrafficChart } from "./TrafficChart";
import { totalRequests } from "./traffic";
import { UpgradeNotice } from "./UpgradeNotice";
import { Workers } from "./Workers";

const MEMORY_ZONES: Record<string, string> = {
  soaig_control: "Control",
  soaig_counters: "Quota counters",
  soaig_health: "Health checks",
  soaig_metrics: "Metrics",
};

export function GatewayPage({ name }: { name: string }) {
  const { t } = useI18n();
  const { administrator } = useAccount();
  const { gateways, traffic, error } = useFleet();
  const gateway = gateways?.items.find((candidate) => candidate.name === name);

  const points = traffic.points.flatMap(({ at, gateways: rates }) => {
    const rate = rates[name];
    return rate ? [{ at, ...rate }] : [];
  });

  return (
    <>
      <PageHeader
        title={name}
        parent={{ label: t("Fleet"), to: { page: "fleet", cluster: gateway?.cluster } }}
      >
        {gateway?.state === "offline" && administrator && <RemoveGateway name={name} />}
        {gateway && (
          <StateBadge
            state={gateway.state}
            refused={Boolean(gateway.last_error)}
            lastSeenAt={gateway.last_seen_at}
          />
        )}
      </PageHeader>
      {error && <ErrorNotice error={error} />}
      {!gateways && !error && <Loading />}
      {gateways && !gateway && <Notice tone="warning">{t("This gateway is not known.")}</Notice>}
      {gateways && gateway && (
        <>
          {gateway.last_error && (
            <Notice tone="critical" title={t("This gateway refused the last configuration")}>
              <pre>{gateway.last_error}</pre>
            </Notice>
          )}
          {gateway.upgrade_needed && (
            <UpgradeNotice
              title={t("This gateway runs an older version of Soaig")}
              version={gateways.control_plane_version}
            />
          )}
          {isSaturated(gateway) && (
            <Notice tone="warning" title={t("This gateway is saturated")}>
              {t(
                "Requests wait for a worker, or 40% of the connections are taken. Add workers if CPUs are free, or a gateway.",
              )}
            </Notice>
          )}
          <section className="band lights">
            <h2>{t("Requests per second")}</h2>
            <TrafficChart points={points} />
          </section>
          <div className="columns">
            <Facts gateway={gateway} />
            <Workers load={gateway.status?.worker_load} />
            <Memory usage={gateway.status?.shared_memory} />
            <Targets targets={gateway.status?.targets} />
            <Plugins versions={gateway.status?.plugins} />
          </div>
        </>
      )}
    </>
  );
}

function RemoveGateway({ name }: { name: string }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const [isAsking, setIsAsking] = useState(false);

  const remove = async () => {
    await api.removeGateway(name);
    refresh();
    notify(t("{name} is removed.", { name }));
    navigate({ page: "fleet" }, { replace: true });
  };

  return (
    <>
      <button type="button" className="button danger" onClick={() => setIsAsking(true)}>
        {t("Remove")}
      </button>
      {isAsking && (
        <DeleteDialog
          name={name}
          title={t("Remove {name}?", { name })}
          action={t("Remove")}
          consequence={t("Its certificate is refused from now on. To bring it back, give it a new token.")}
          onDelete={remove}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Facts({ gateway }: { gateway: Gateway }) {
  const { t, number, date } = useI18n();
  const status = gateway.status ?? {};
  const facts: [string, ReactNode][] = [
    [t("Version of Soaig"), gateway.agent_version || "–"],
    [t("Configuration"), t("version {version}", { version: gateway.snapshot_version })],
    [t("Started"), status.started_at ? date(new Date(status.started_at * 1000).toISOString()) : "–"],
    [t("Workers"), status.workers ?? "–"],
    [
      t("Open connections"),
      number(status.connections_active ?? 0) +
        (status.connections_limit ? ` / ${number(status.connections_limit)}` : ""),
    ],
    [t("Requests since the start"), number(totalRequests(status))],
    ...Object.entries(status.requests ?? {}).map(([name, count]): [string, ReactNode] => [
      name,
      number(count),
    ]),
  ];
  return (
    <Card title={t("State")}>
      <dl className="facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function Memory({ usage = {} }: { usage?: GatewayStatus["shared_memory"] }) {
  const { t, number } = useI18n();
  return (
    <Card title={t("Shared memory")}>
      {Object.entries(usage).map(([zone, share]) => {
        const label = t(MEMORY_ZONES[zone] ?? zone);
        return (
          <div key={zone} className="usage">
            <span>{label}</span>
            <span>{number(share, { style: "percent", maximumFractionDigits: 1 })}</span>
            <meter aria-label={label} value={share} high={0.8} optimum={0} />
          </div>
        );
      })}
    </Card>
  );
}

function Targets({ targets = [] }: Pick<GatewayStatus, "targets">) {
  const { t } = useI18n();
  return (
    <Card title={t("Health of the targets")}>
      {targets.length === 0 && <p className="hint">{t("No upstream has a health check.")}</p>}
      <ul className="lines">
        {targets.map(({ upstream, target, healthy }) => (
          <li key={`${upstream} ${target}`}>
            <span>
              {upstream} <code>{target}</code>
            </span>
            <Badge tone={healthy ? "good" : "critical"}>{t(healthy ? "Healthy" : "Unhealthy")}</Badge>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Plugins({ versions = {} }: { versions?: GatewayStatus["plugins"] }) {
  const { t } = useI18n();
  return (
    <Card title={t("Installed plugins")}>
      <ul className="lines">
        {Object.entries(versions)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([name, version]) => (
            <li key={name}>
              <code>{name}</code>
              <span>{version}</span>
            </li>
          ))}
      </ul>
    </Card>
  );
}
