import { type FormEvent, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { WorkspaceType } from "../api/types";
import { useResource } from "../api/useResource";
import { Link, navigate } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { Manager } from "./Manager";
import { useWorkspaces } from "./WorkspacesProvider";
import { TypeBadge, typeLabel, WORKSPACE_TYPES } from "./WorkspaceType";

export function WorkspacesPage() {
  const { t, date } = useI18n();
  const { administrator } = useAccount();
  const { workspaces, error, reload } = useWorkspaces();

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
                <th>{t("Type")}</th>
                <th>{t("Manager")}</th>
                <th className="numeric">{t("Services")}</th>
                <th>{t("Domains")}</th>
                <th>{t("Plugins")}</th>
                <th>{t("Created")}</th>
              </tr>
            </thead>
            <tbody>
              {workspaces.map((workspace) => {
                const { name, type, hosts, plugins, created_at } = workspace;
                return (
                  <tr key={name}>
                    <th scope="row">
                      <Link to={{ page: "workspace", workspace: name }}>{name}</Link>
                    </th>
                    <td>{type ? <TypeBadge type={type} /> : t("Without a type")}</td>
                    <td>
                      <Manager workspace={workspace} />
                    </td>
                    <td className="numeric">
                      <ServiceCount workspace={name} />
                    </td>
                    <td>{hosts ? hosts.join(", ") || t("None") : t("All the traffic")}</td>
                    <td>{plugins ? plugins.length || t("None") : t("All the plugins")}</td>
                    <td className="nowrap">{date(created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {administrator && <CreateWorkspace onCreated={open} />}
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
  const [type, setType] = useState<WorkspaceType | "">("");
  const [error, setError] = useState<Error>();

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setError(undefined);
    try {
      await api.createWorkspace(name, type as WorkspaceType); // the form requires one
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
        <select
          required
          aria-label={t("Type")}
          value={type}
          onChange={(e) => setType(e.target.value as WorkspaceType)}
        >
          <option value="">{t("Choose a type")}</option>
          {WORKSPACE_TYPES.map((type) => (
            <option key={type} value={type}>
              {typeLabel(t, type)}
            </option>
          ))}
        </select>
        <button type="submit" className="button primary">
          {t("Create")}
        </button>
      </div>
    </form>
  );
}
