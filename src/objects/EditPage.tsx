import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { Kind } from "../api/types";
import { useResource } from "../api/useResource";
import { Link, navigate, type Route, type Tab } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { PluginsTab } from "../plugins/PluginsTab";
import type { Place } from "../plugins/pluginOrder";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { PluginLogo } from "../ui/PluginLogo";
import { Tabs } from "../ui/Tabs";
import { useToast } from "../ui/Toast";
import { useIsAllowed } from "../workspaces/WorkspacesProvider";
import { EditForm } from "./EditForm";
import { KIND_DESCRIPTIONS } from "./kinds";
import { RELATIONS, RelatedObjects } from "./RelatedObjects";

interface EditPageProps extends Tab {
  workspace: string;
  kind: Kind;
  name: string;
}

export function EditPage({ workspace, kind, name, tab, plugin: opened }: EditPageProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const { mayEdit } = useAccount();
  const mayUseMcp = useIsAllowed(workspace, "mcp");
  const {
    data: object,
    error,
    reload,
  } = useResource(`${workspace}/${kind}/${name}`, () => api.get(workspace, kind, name));
  const [isDeleting, setIsDeleting] = useState(false);

  const { title, deletion } = KIND_DESCRIPTIONS[kind];
  const collection = { page: "list", workspace, kind } as const;
  const plugin = object?.plugin as string | undefined;
  const relation = RELATIONS[kind].find((candidate) => candidate.kind === tab);
  const place = placeOf(kind, name, object?.service as string | undefined);
  const showsPlugins = place && tab === "plugins";
  const isFirstTab = !relation && !showsPlugins;
  const tabs = [
    ...RELATIONS[kind].map((candidate) => candidate.kind),
    ...(place ? ["plugins" as const] : []),
  ];
  const at = (tab?: string, plugin?: string): Route => ({ page: "edit", workspace, kind, name, tab, plugin });

  const remove = async () => {
    await api.delete(workspace, kind, name);
    refresh();
    notify(t("{name} is deleted.", { name }));
    navigate(collection, { replace: true });
  };

  return (
    <>
      <PageHeader
        title={name}
        parent={{ label: t(title), to: collection }}
        logo={plugin && <PluginLogo plugin={plugin} />}
      >
        {kind === "services" && mayUseMcp && (
          <Link to={{ page: "mcp", workspace, service: name }} className="button">
            {t("Expose as MCP")}
          </Link>
        )}
        <Link to={{ page: "audit", filter: { workspace, kind: kind.slice(0, -1), name } }} className="button">
          {t("History")}
        </Link>
        {object && mayEdit(workspace) && (
          <button type="button" className="button danger" onClick={() => setIsDeleting(true)}>
            {t("Delete")}
          </button>
        )}
      </PageHeader>
      {plugin && <p className="summary">{plugin}</p>}
      {error && <ErrorNotice error={error} />}
      {!error && !object && <Loading />}
      {object && (
        <>
          {tabs.length > 0 && (
            <Tabs
              tabs={[
                { label: t("Settings"), to: at(), isCurrent: isFirstTab },
                ...tabs.map((kind) => ({
                  label: t(KIND_DESCRIPTIONS[kind].title),
                  to: at(kind),
                  isCurrent: tab === kind,
                })),
              ]}
            />
          )}
          {/* Stays there behind the other tabs, with what is not saved. */}
          <div hidden={!isFirstTab}>
            <EditForm kind={kind} object={object} onSaved={reload} />
          </div>
          {relation && <RelatedObjects key={tab} workspace={workspace} name={name} {...relation} />}
          {showsPlugins && (
            <PluginsTab
              workspace={workspace}
              place={place}
              opened={opened}
              to={(plugin) => at("plugins", plugin)}
            />
          )}
        </>
      )}
      {isDeleting && (
        <DeleteDialog
          name={name}
          consequence={t(deletion)}
          onDelete={remove}
          onClose={() => setIsDeleting(false)}
        />
      )}
    </>
  );
}

/** The place of an object that plugins can be limited to. */
function placeOf(kind: Kind, name: string, service?: string): Place | undefined {
  if (kind === "services") return { service: name };
  if (kind === "routes") return { route: name, service };
  return kind === "consumers" ? { consumer: name } : undefined;
}
