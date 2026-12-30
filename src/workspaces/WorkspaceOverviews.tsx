import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { Link } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { useInfrastructure } from "../infrastructure/useInfrastructure";
import { Badge, type Tone } from "../ui/Badge";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { overviewOf, type WorkspaceOverview, type WorkspaceState } from "./overview";
import { useWorkspaces } from "./WorkspacesProvider";
import { TypeBadge } from "./WorkspaceType";

// The gateways, which come next on the page, stay close.
const SHOWN = 8;

const TONES: Record<WorkspaceState, Tone> = {
  unserved: "critical",
  error: "critical",
  degraded: "warning",
  ok: "good",
  idle: "neutral",
  empty: "neutral",
};

/** What happens in each workspace that the user may read, the ones in trouble first. */
export function WorkspaceOverviews({ cluster }: { cluster?: string }) {
  const { t } = useI18n();
  const { error: fleetError } = useFleet();
  const { sources, error } = useInfrastructure();
  const [complete, setComplete] = useState(false);

  const overviews = sources && overviewOf(sources, cluster);
  if (overviews?.length === 0) return null;
  const hidden = complete ? 0 : Math.max(0, (overviews?.length ?? 0) - SHOWN);
  return (
    <section className="overviews">
      {error && error !== fleetError && <ErrorNotice error={error} />}
      {!overviews && !error && <Loading />}
      {overviews?.every(({ services }) => services === 0) && <FirstApi />}
      {overviews && <OverviewTable overviews={hidden > 0 ? overviews.slice(0, SHOWN) : overviews} />}
      {hidden > 0 && (
        <button type="button" className="button small" onClick={() => setComplete(true)}>
          {t("{count} more", { count: hidden })}
        </button>
      )}
    </section>
  );
}

/** What to do next, once a gateway runs. */
function FirstApi() {
  const { t } = useI18n();
  const { current: workspace } = useWorkspaces();
  if (!useAccount().mayEdit(workspace)) return null;
  return (
    <div className="empty">
      <h2>{t("Your gateways are ready")}</h2>
      <p>{t("They have no API to serve yet.")}</p>
      <Link to={{ page: "publish", workspace }} className="button primary">
        {t("Publish an API")}
      </Link>
    </div>
  );
}

function OverviewTable({ overviews }: { overviews: WorkspaceOverview[] }) {
  const { t, number } = useI18n();
  const { workspaces = [] } = useWorkspaces();
  return (
    <div className="table-scroll">
      <table>
        <caption>{t("Workspaces")}</caption>
        <thead>
          <tr>
            <th>{t("Name")}</th>
            <th>{t("State")}</th>
            <th className="numeric">{t("Services")}</th>
            <th className="numeric">{t("Gateways online")}</th>
            <th className="numeric">{t("Requests in 2 minutes")}</th>
            <th className="numeric">{t("Errors 5xx")}</th>
            <th className="numeric">{t("Active consumers")}</th>
          </tr>
        </thead>
        <tbody>
          {overviews.map((overview) => {
            const { name, services, gateways, traffic } = overview;
            return (
              <tr key={name}>
                <th scope="row">
                  <Link to={{ page: "list", workspace: name, kind: "services" }}>{name}</Link>{" "}
                  <TypeBadge type={workspaces.find((workspace) => workspace.name === name)?.type} />
                </th>
                <td>
                  <OverviewState overview={overview} />
                </td>
                <td className="numeric">{number(services)}</td>
                <td className="numeric">
                  {gateways.online}/{gateways.total}
                </td>
                <td className="numeric">{traffic ? number(traffic.requests) : "–"}</td>
                <td className="numeric">
                  {traffic?.requests
                    ? number(traffic.errors / traffic.requests, {
                        style: "percent",
                        maximumFractionDigits: 2,
                      })
                    : "–"}
                </td>
                <td className="numeric">{traffic ? number(traffic.consumers) : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Leads to the map of the workspace, which tells the services in trouble. */
function OverviewState({ overview: { name, state, failing, services } }: { overview: WorkspaceOverview }) {
  const { t } = useI18n();
  if (!state) return "–";
  const problems = t("Services in trouble: {count}/{total}", { count: failing, total: services });
  const labels: Record<WorkspaceState, string> = {
    unserved: t("No gateway online"),
    error: problems,
    degraded: problems,
    ok: "OK",
    idle: t("No traffic"),
    empty: t("No service"),
  };
  return (
    <Link to={{ page: "infrastructure", workspace: name }} className="badge-link">
      <Badge tone={TONES[state]}>{labels[state]}</Badge>
    </Link>
  );
}
