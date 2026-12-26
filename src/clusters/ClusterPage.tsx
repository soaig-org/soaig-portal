import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import { useResource } from "../api/useResource";
import { Link, navigate } from "../app/router";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useToast } from "../ui/Toast";
import { ClusterForm } from "./ClusterForm";

/** The workspaces of a cluster. Without a name, declares one before its gateways connect. */
export function ClusterPage({ name }: { name?: string }) {
  const { t } = useI18n();
  const parent = { label: t("Clusters"), to: { page: "clusters" } } as const;
  if (name) return <ExistingCluster name={name} parent={parent} />;
  return (
    <>
      <PageHeader title={t("New cluster")} parent={parent} />
      <ClusterForm />
    </>
  );
}

interface ExistingClusterProps {
  name: string;
  parent: { label: string; to: { page: "clusters" } };
}

function ExistingCluster({ name, parent }: ExistingClusterProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { administrator } = useAccount();
  const { data: cluster, error } = useResource(name, () => api.cluster(name));
  const [isDeleting, setIsDeleting] = useState(false);

  const remove = async () => {
    await api.deleteCluster(name);
    notify(t("{name} is deleted.", { name }));
    navigate({ page: "clusters" }, { replace: true });
  };

  return (
    <>
      <PageHeader title={name} parent={parent}>
        <Link to={{ page: "fleet", cluster: name }} className="button">
          {t("Its gateways")}
        </Link>
        {cluster && administrator && (
          <button type="button" className="button danger" onClick={() => setIsDeleting(true)}>
            {t("Delete")}
          </button>
        )}
      </PageHeader>
      {error && <ErrorNotice error={error} />}
      {!cluster && !error && <Loading />}
      {cluster && administrator && <ClusterForm cluster={cluster} />}
      {cluster && !administrator && (
        <ul className="lines" aria-label={t("Workspaces")}>
          {cluster.workspaces.map((workspace) => (
            <li key={workspace}>
              <Link to={{ page: "list", workspace, kind: "services" }}>{workspace}</Link>
            </li>
          ))}
        </ul>
      )}
      {isDeleting && (
        <DeleteDialog
          name={name}
          consequence={t("Only a cluster whose gateways have stopped for an hour can be deleted.")}
          onDelete={remove}
          onClose={() => setIsDeleting(false)}
        />
      )}
    </>
  );
}
