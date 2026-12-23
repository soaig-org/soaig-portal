import { type FormEvent, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { Workspace } from "../api/types";
import { useResource } from "../api/useResource";
import { Link, navigate } from "../app/router";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useToast } from "../ui/Toast";
import { HostsDialog } from "./HostsDialog";
import { DEFAULT_WORKSPACE, useWorkspaces } from "./WorkspacesProvider";

export function WorkspacesPage() {
  const { t, date } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { administrator } = useAccount();
  const { workspaces, error, reload } = useWorkspaces();
  const [deleting, setDeleting] = useState<string>();
  const [limiting, setLimiting] = useState<Workspace>();

  const remove = async (name: string) => {
    await api.deleteWorkspace(name);
    setDeleting(undefined);
    reload();
    notify(t("{name} is deleted.", { name }));
  };

  /** A new workspace becomes the current one: what comes next is its first service. */
  const open = (name: string) => {
    reload();
    navigate({ page: "list", workspace: name, kind: "services" });
  };

  return (
    <>
      <PageHeader title={t("Workspaces")} />
      <p className="summary">{t("Each one has its own objects, to isolate teams or environments.")}</p>
      {error && <ErrorNotice error={error} />}
      {!workspaces && !error && <Loading />}
      {workspaces && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{t("Name")}</th>
                <th className="numeric">{t("Services")}</th>
                <th>{t("Domains")}</th>
                <th>{t("Created")}</th>
                <td />
              </tr>
            </thead>
            <tbody>
              {workspaces.map((workspace) => {
                const { name, hosts, created_at } = workspace;
                return (
                  <tr key={name}>
                    <th scope="row">
                      <Link to={{ page: "list", workspace: name, kind: "services" }}>{name}</Link>
                    </th>
                    <td className="numeric">
                      <ServiceCount workspace={name} />
                    </td>
                    <td>{hosts ? hosts.join(", ") || t("None") : t("All the traffic")}</td>
                    <td className="nowrap">{date(created_at)}</td>
                    <td className="row-actions">
                      {administrator && (
                        <button
                          type="button"
                          className="button small"
                          aria-label={t("Domains of {name}", { name })}
                          onClick={() => setLimiting(workspace)}
                        >
                          {t("Domains")}
                        </button>
                      )}
                      {administrator && name !== DEFAULT_WORKSPACE && (
                        <button
                          type="button"
                          className="button small"
                          aria-label={t("Delete {name}", { name })}
                          onClick={() => setDeleting(name)}
                        >
                          {t("Delete")}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {administrator && <CreateWorkspace onCreated={open} />}
      {limiting && (
        <HostsDialog
          workspace={limiting}
          onSaved={() => {
            setLimiting(undefined);
            reload();
            notify(t("The domains of {name} are saved.", { name: limiting.name }));
          }}
          onClose={() => setLimiting(undefined)}
        />
      )}
      {deleting && (
        <DeleteDialog
          name={deleting}
          consequence={t("Only an empty workspace can be deleted.")}
          onDelete={() => remove(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  );
}

function ServiceCount({ workspace }: { workspace: string }) {
  const { number } = useI18n();
  const api = useApi();
  const { data: services } = useResource(`services of ${workspace}`, () => api.list(workspace, "services"));
  return services ? number(services.length) : "–";
}

function CreateWorkspace({ onCreated }: { onCreated(name: string): void }) {
  const { t } = useI18n();
  const api = useApi();
  const [name, setName] = useState("");
  const [error, setError] = useState<Error>();

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setError(undefined);
    try {
      await api.createWorkspace(name);
      onCreated(name);
    } catch (failure) {
      setError(failure as Error);
    }
  };

  return (
    <form className="inline-form" onSubmit={create}>
      {error && <ErrorNotice error={error} />}
      <label htmlFor="workspace-name">{t("New workspace")}</label>
      <div>
        <input
          id="workspace-name"
          required
          autoComplete="off"
          spellCheck={false}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className="button primary">
          {t("Create")}
        </button>
      </div>
    </form>
  );
}
