import { Fragment, useState } from "react";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { Icon } from "../ui/Icon";
import type { AlertCounts, RouteSummary } from "./security";
import { alertsOf, workspacesOf } from "./security";

/** The alerts of each workspace, which opens on its routes. Each route leads to what was found on it. */
export function AlertTable({ routes }: { routes: RouteSummary[] }) {
  const { t } = useI18n();
  const [chosen, setChosen] = useState<ReadonlyMap<string, boolean>>(new Map());
  const workspaces = workspacesOf(routes);
  // Rare: the column only takes room when it says something.
  const someNotInspected = routes.some(({ notInspected }) => notInspected > 0);
  // Alone, a workspace has nothing to be compared with: its routes are what matters.
  const isOpen = (name: string) => chosen.get(name) ?? workspaces.length === 1;
  return (
    <div className="table-scroll">
      <table className="alerts">
        <caption>{t("Alerts by workspace, in 24 hours")}</caption>
        <thead>
          <tr>
            <th>{t("Workspace and route")}</th>
            <th className="numeric">{t("Alerts")}</th>
            <th className="numeric">{t("Let through")}</th>
            <th className="numeric">{t("Refused")}</th>
            {someNotInspected && <th className="numeric">{t("Not inspected")}</th>}
          </tr>
        </thead>
        <tbody>
          {workspaces.map(({ workspace, routes: own, ...counts }) => (
            <Fragment key={workspace}>
              <tr>
                <th scope="row">
                  <button
                    type="button"
                    className="link"
                    aria-expanded={isOpen(workspace)}
                    onClick={() => setChosen(new Map(chosen).set(workspace, !isOpen(workspace)))}
                  >
                    <Icon name="forward" />
                    {workspace}
                  </button>
                </th>
                <Counts counts={counts} someNotInspected={someNotInspected} />
              </tr>
              {isOpen(workspace) &&
                own.map((summary) => (
                  <tr key={summary.route} className="alerts-route">
                    <th scope="row">
                      <Link to={{ page: "route-security", workspace, route: summary.route }}>
                        {summary.route}
                      </Link>
                    </th>
                    <Counts counts={summary} someNotInspected={someNotInspected} />
                  </tr>
                ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Counts({ counts, someNotInspected }: { counts: AlertCounts; someNotInspected: boolean }) {
  const { number } = useI18n();
  return (
    <>
      <td className="numeric">{number(alertsOf(counts))}</td>
      <td className="numeric">{number(counts.passed)}</td>
      <td className="numeric">{number(counts.refused)}</td>
      {someNotInspected && <td className="numeric">{number(counts.notInspected)}</td>}
    </>
  );
}
