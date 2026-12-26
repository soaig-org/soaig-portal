import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { Cluster } from "../api/types";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { UpgradeBadge } from "../fleet/UpgradeNotice";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";

export function ClustersPage() {
  const { t } = useI18n();
  const api = useApi();
  const { administrator } = useAccount();
  const { data: clusters, error } = useResource("clusters", () => api.clusters());

  return (
    <>
      <PageHeader title={t("Clusters")}>
        {administrator && (
          <Link to={{ page: "cluster" }} className="button primary">
            <Icon name="plus" /> {t("New cluster")}
          </Link>
        )}
      </PageHeader>
      <p className="summary">
        {t("Gateways grouped by project. Each cluster only receives the configuration of its workspaces.")}
      </p>
      {error && <ErrorNotice error={error} />}
      {!clusters && !error && <Loading />}
      {clusters?.length === 0 && (
        <div className="empty">
          <h2>{t("No cluster yet")}</h2>
          <p>{t("A gateway that starts with SOAIG_CLUSTER makes its cluster appear here.")}</p>
        </div>
      )}
      {clusters && clusters.length > 0 && <ClusterTable clusters={clusters} />}
    </>
  );
}

function ClusterTable({ clusters }: { clusters: Cluster[] }) {
  const { t, number } = useI18n();
  const gateways = useFleet().gateways?.items ?? [];
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{t("Name")}</th>
            <th>{t("Workspaces")}</th>
            <th className="numeric">{t("Gateways")}</th>
          </tr>
        </thead>
        <tbody>
          {clusters.map(({ name, workspaces, data_planes }) => (
            <tr key={name}>
              <th scope="row">
                <Link to={{ page: "cluster", name }}>{name}</Link>
              </th>
              <td>
                {workspaces.length > 0 ? (
                  workspaces.join(", ")
                ) : (
                  <Badge tone="warning">{t("No workspace: it serves nothing")}</Badge>
                )}
              </td>
              <td className="numeric">
                <UpgradeBadge gateways={gateways.filter(({ cluster }) => cluster === name)} />{" "}
                {number(data_planes)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
