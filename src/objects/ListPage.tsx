import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import { type Kind, PROVIDED_KINDS } from "../api/types";
import { useResource } from "../api/useResource";
import { Link, type Route } from "../app/router";
import { useI18n } from "../i18n";
import { PluginPath } from "../plugins/PluginPath";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";
import { KIND_DESCRIPTIONS } from "./kinds";
import { MissingSecrets } from "./MissingSecrets";
import { ObjectTable } from "./ObjectTable";
import { ProvidedObjects } from "./ProvidedObjects";

export function ListPage({ workspace, kind }: { workspace: string; kind: Kind }) {
  const { t } = useI18n();
  const api = useApi();
  const {
    data: objects,
    error,
    reload,
  } = useResource(`${workspace}/${kind}`, () => api.list(workspace, kind));
  const { mayEdit } = useAccount();
  const [search, setSearch] = useState("");

  const { title, create, summary } = KIND_DESCRIPTIONS[kind];
  const createRoute: Route = { page: "new", workspace, kind };
  const createLink = mayEdit(workspace) && (
    <Link to={createRoute} className="button primary">
      <Icon name="plus" /> {t(create)}
    </Link>
  );
  // Every field counts: a route is also found by its path, a key by its consumer.
  const providedKind = PROVIDED_KINDS.find((candidate) => candidate === kind);
  const words = search.toLowerCase();
  const found = objects?.filter((object) => JSON.stringify(object).toLowerCase().includes(words));

  return (
    <>
      <PageHeader title={t(title)}>{objects && objects.length > 0 && createLink}</PageHeader>
      <p className="summary">{t(summary)}</p>
      {error && <ErrorNotice error={error} />}
      {kind === "plugins" && <MissingSecrets workspace={workspace} />}
      {!objects && !error && <Loading />}
      {objects?.length === 0 && (
        <div className="empty">
          <h2>{t("Nothing here yet")}</h2>
          {kind === "services" && mayEdit(workspace) && (
            <Link to={{ page: "publish", workspace }} className="button primary">
              {t("Publish an API")}
            </Link>
          )}{" "}
          {createLink}
        </div>
      )}
      {objects && objects.length > 0 && found && (
        <>
          {kind === "plugins" && <PluginPath workspace={workspace} plugins={objects} />}
          <input
            type="search"
            className="search"
            aria-label={t("Search")}
            placeholder={t("Search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {found.length > 0 ? (
            <ObjectTable
              workspace={workspace}
              kind={kind}
              objects={found}
              byScope={kind === "plugins"}
              reload={reload}
            />
          ) : (
            <p className="hint">{t("Nothing matches “{search}”.", { search })}</p>
          )}
        </>
      )}
      {objects && providedKind && <ProvidedObjects workspace={workspace} kind={providedKind} />}
    </>
  );
}
