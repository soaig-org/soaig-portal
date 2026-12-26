import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { PluginManifest, StoredObject } from "../api/types";
import { useResource } from "../api/useResource";
import { Link, NEW, navigate, type Route } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { EditForm } from "../objects/EditForm";
import { KIND_DESCRIPTIONS } from "../objects/kinds";
import { NewForm } from "../objects/NewForm";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { PluginLogo } from "../ui/PluginLogo";
import { useToast } from "../ui/Toast";
import { OrderTable } from "./OrderTable";
import { beforeAuthentication, type Place, rowsAt } from "./pluginOrder";

interface PluginsTabProps {
  workspace: string;
  place: Place;
  /** The plugin to change, or NEW. Absent for the list. */
  opened?: string;
  /** The address of the list, or of one of its plugins. */
  to(plugin?: string): Route;
}

/** The plugins of an object or of a workspace: the ones set there, and the ones that it inherits. */
export function PluginsTab({ workspace, place, opened, to }: PluginsTabProps) {
  const { t } = useI18n();
  const api = useApi();
  const { data, error, reload } = useResource(`plugins of ${workspace}`, async () => {
    const [plugins, manifests] = await Promise.all([api.list(workspace, "plugins"), api.pluginManifests()]);
    return { plugins, manifests };
  });

  if (error) return <ErrorNotice error={error} />;
  if (!data) return <Loading />;
  if (!opened) return <PluginList workspace={workspace} place={place} to={to} {...data} reload={reload} />;

  const object = data.plugins.find(({ name }) => name === opened);
  return (
    <section>
      <Link to={to()} className="button small">
        <Icon name="back" /> {t("All the plugins")}
      </Link>
      {opened === NEW && (
        <NewPlugin
          workspace={workspace}
          place={place}
          onCreated={({ name, paths }) => {
            reload();
            // On its own paths, it is not in this list.
            navigate(paths ? { page: "edit", workspace, kind: "plugins", name } : to(), { replace: true });
          }}
        />
      )}
      {object && (
        <>
          <PluginTitle name={object.name} plugin={String(object.plugin)} />
          <EditForm kind="plugins" object={object} hidden={fieldsOf(place)} onSaved={reload} />
        </>
      )}
      {opened !== NEW && !object && <Notice tone="critical">{t("This object does not exist.")}</Notice>}
    </section>
  );
}

/** The scopes that a place decides, or that cannot be combined with it. */
function fieldsOf({ service, route, consumer }: Place): string[] {
  if (consumer) return ["consumer"];
  return service || route ? ["service", "route"] : ["service", "route", "consumer"];
}

function PluginTitle({ name, plugin }: { name: string; plugin: string }) {
  return (
    <h2 className="plugin-title">
      <PluginLogo plugin={plugin} />
      {name}
    </h2>
  );
}

interface NewPluginProps {
  workspace: string;
  place: Place;
  onCreated(object: StoredObject): void;
}

function NewPlugin({ workspace, place, onCreated }: NewPluginProps) {
  const { t } = useI18n();
  const [plugin, setPlugin] = useState<string>();
  const { service, route, consumer } = place;
  // A plugin is limited to a route or to a service, not to both.
  const scope = route ? { route } : { ...(service && { service }), ...(consumer && { consumer }) };
  return (
    <>
      {plugin ? (
        <PluginTitle name={plugin} plugin={plugin} />
      ) : (
        <h2 className="plugin-title">{t("New plugin")}</h2>
      )}
      <NewForm
        workspace={workspace}
        kind="plugins"
        preset={{ ...scope, ...(plugin && { plugin }) } as Record<string, string>}
        hidden={fieldsOf(place)}
        onChoosePlugin={setPlugin}
        onCreated={onCreated}
      />
    </>
  );
}

interface PluginListProps extends Omit<PluginsTabProps, "opened"> {
  plugins: StoredObject[];
  manifests: PluginManifest[];
  reload(): void;
}

function PluginList({ workspace, place, to, plugins, manifests, reload }: PluginListProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const { mayEdit } = useAccount();
  const [deleting, setDeleting] = useState<string>();

  const rows = rowsAt(place, plugins, manifests);
  const early = beforeAuthentication(rows, manifests);
  const remove = async (name: string) => {
    await api.delete(workspace, "plugins", name);
    setDeleting(undefined);
    refresh();
    reload();
    notify(t("{name} is deleted.", { name }));
  };

  return (
    <section>
      <header className="plugin-list-header">
        <p className="hint">
          {place.consumer
            ? t(
                "From the first to the last to run. The order is the same for every consumer: change it on the workspace, a service or a route.",
              )
            : t("From the first to the last to run. To change the order, drag a plugin or use its arrows.")}
        </p>
        {mayEdit(workspace) && (
          <Link to={to(NEW)} className="button primary">
            <Icon name="plus" /> {t("Add a plugin")}
          </Link>
        )}
      </header>
      {early.length > 0 && (
        <Notice tone="warning" title={t("Before the authentication: {names}", { names: early.join(", ") })}>
          {t("They do not know the consumer there, and they also see the requests that are then refused.")}
        </Notice>
      )}
      {rows.length === 0 ? (
        <p className="empty">{t("No plugin here yet, and none that applies from elsewhere.")}</p>
      ) : (
        <OrderTable
          place={place}
          rows={rows}
          manifests={manifests}
          editable={mayEdit(workspace)}
          to={to}
          reload={reload}
          onDelete={setDeleting}
        />
      )}
      {deleting && (
        <DeleteDialog
          name={deleting}
          consequence={t(KIND_DESCRIPTIONS.plugins.deletion)}
          onDelete={() => remove(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </section>
  );
}
