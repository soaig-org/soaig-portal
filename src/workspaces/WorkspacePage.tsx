import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { AlertsForm } from "../alerts/AlertsForm";
import { useApi } from "../api/session";
import { Link, navigate, type Route, type Tab } from "../app/router";
import { CertificatesTab } from "../certificates/CertificatesTab";
import { useI18n } from "../i18n";
import { PluginsTab } from "../plugins/PluginsTab";
import { StatusPageTab } from "../statusPage/StatusPageTab";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { Tabs } from "../ui/Tabs";
import { useToast } from "../ui/Toast";
import { AllowedPluginsForm } from "./AllowedPluginsForm";
import { HostsForm } from "./HostsForm";
import { Manager } from "./Manager";
import { ManagerForm } from "./ManagerForm";
import { TypeForm } from "./TypeForm";
import { DEFAULT_WORKSPACE, useWorkspaces } from "./WorkspacesProvider";
import { TypeBadge } from "./WorkspaceType";

/** What applies to a whole workspace: its plugins, and the limits that an administrator sets. */
export function WorkspacePage({ name, tab, plugin }: Tab & { name: string }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { administrator, mayEdit } = useAccount();
  const { workspaces, error, reload } = useWorkspaces();
  const [isDeleting, setIsDeleting] = useState(false);

  const workspace = workspaces?.find((candidate) => candidate.name === name);
  const at = (tab?: string, plugin?: string): Route => ({ page: "workspace", workspace: name, tab, plugin });
  const remove = async () => {
    await api.deleteWorkspace(name);
    reload();
    notify(t("{name} is deleted.", { name }));
    navigate({ page: "workspaces" }, { replace: true });
  };

  return (
    <>
      <PageHeader title={name} parent={{ label: t("Workspaces"), to: { page: "workspaces" } }}>
        <Link to={{ page: "audit", filter: { workspace: name } }} className="button">
          {t("History")}
        </Link>
        {administrator && name !== DEFAULT_WORKSPACE && (
          <button type="button" className="button danger" onClick={() => setIsDeleting(true)}>
            {t("Delete")}
          </button>
        )}
      </PageHeader>
      {workspace && (
        <p className="summary">
          <TypeBadge type={workspace.type} /> {t("Manager:")} <Manager workspace={workspace} />
        </p>
      )}
      <Tabs
        tabs={[
          { label: t("Plugins"), to: at(), isCurrent: tab === undefined },
          { label: t("Domains"), to: at("domains"), isCurrent: tab === "domains" },
          { label: t("Certificates"), to: at("certificates"), isCurrent: tab === "certificates" },
          { label: t("Allowed plugins"), to: at("allowed-plugins"), isCurrent: tab === "allowed-plugins" },
          ...(mayEdit(name)
            ? [{ label: t("Email alerts"), to: at("alerts"), isCurrent: tab === "alerts" }]
            : []),
          ...(administrator
            ? [
                { label: t("Status page"), to: at("status-page"), isCurrent: tab === "status-page" },
                { label: t("Type"), to: at("type"), isCurrent: tab === "type" },
                { label: t("Manager"), to: at("manager"), isCurrent: tab === "manager" },
              ]
            : []),
        ]}
      />
      {error && <ErrorNotice error={error} />}
      {!workspaces && !error && <Loading />}
      {workspaces && !workspace && <Notice tone="critical">{t("This object does not exist.")}</Notice>}
      {workspace && tab === undefined && (
        <PluginsTab workspace={name} place={{}} opened={plugin} to={(plugin) => at(undefined, plugin)} />
      )}
      {workspace && tab === "domains" && (
        <HostsForm
          workspace={workspace}
          onSaved={() => {
            reload();
            notify(t("The domains of {name} are saved.", { name }));
          }}
        />
      )}
      {workspace && tab === "certificates" && <CertificatesTab workspace={workspace} onSaved={reload} />}
      {workspace && tab === "allowed-plugins" && (
        <AllowedPluginsForm
          workspace={workspace}
          onSaved={() => {
            reload();
            notify(t("The plugins of {name} are saved.", { name }));
          }}
        />
      )}
      {workspace && tab === "alerts" && (
        <>
          <p className="summary">
            {t("One email when a problem of this workspace starts, and one when it ends.")}
          </p>
          <AlertsForm workspace={name} />
        </>
      )}
      {workspace && tab === "status-page" && <StatusPageTab workspace={name} />}
      {workspace && administrator && tab === "type" && (
        <TypeForm
          workspace={workspace}
          onSaved={() => {
            reload();
            notify(t("The type of {name} is saved.", { name }));
          }}
        />
      )}
      {workspace && administrator && tab === "manager" && (
        <ManagerForm
          workspace={workspace}
          onSaved={() => {
            reload();
            notify(t("The manager of {name} is saved.", { name }));
          }}
        />
      )}
      {isDeleting && (
        <DeleteDialog
          name={name}
          consequence={t("Only an empty workspace can be deleted.")}
          onDelete={remove}
          onClose={() => setIsDeleting(false)}
        />
      )}
    </>
  );
}
