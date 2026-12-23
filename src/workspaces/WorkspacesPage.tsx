import { type FormEvent, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useWorkspaces } from "./WorkspacesProvider";

export function WorkspacesPage() {
  const { t, date } = useI18n();
  const { administrator } = useAccount();
  const { workspaces, error, reload } = useWorkspaces();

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
                <th>{t("Plugins")}</th>
                <th>{t("Created")}</th>
              </tr>
            </thead>
            <tbody>
              {workspaces.map(({ name, hosts, plugins, created_at }) => {
                return (
                  <tr key={name}>
                    <th scope="row">
                      <Link to={{ page: "workspace", workspace: name }}>{name}</Link>
                    </th>
                    <td className="numeric">
                      <ServiceCount workspace={name} />
                    </td>
                    <td>{hosts ? hosts.join(", ") || t("None") : t("All the traffic")}</td>
                    <td>{plugins ? plugins.length || t("None") : t("All the plugins")}</td>
                    <td>{date(created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {administrator && <CreateWorkspace onCreated={reload} />}
    </>
  );
}

function ServiceCount({ workspace }: { workspace: string }) {
  const { number } = useI18n();
  const api = useApi();
  const { data: services } = useResource(`services of ${workspace}`, () => api.list(workspace, "services"));
  return services ? number(services.length) : "–";
}

function CreateWorkspace({ onCreated }: { onCreated(): void }) {
  const { t } = useI18n();
  const api = useApi();
  const [name, setName] = useState("");
  const [error, setError] = useState<Error>();

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setError(undefined);
    try {
      await api.createWorkspace(name);
      setName("");
      onCreated();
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
