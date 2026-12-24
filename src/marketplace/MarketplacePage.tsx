import { useState } from "react";
import { ApiError } from "../api/client";
import { useApi } from "../api/session";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useToast } from "../ui/Toast";
import { InstallDialog } from "./InstallDialog";
import { MarketplaceTable } from "./MarketplaceTable";
import { type Entry, entriesOf } from "./versions";

const NO_MARKETPLACE = 409;

/** The plugins that the control plane gives to the gateways, and those that it can fetch. */
export function MarketplacePage() {
  const { t, explain } = useI18n();
  const api = useApi();
  const notify = useToast();
  const marketplace = useResource("marketplace", () => api.marketplace());
  const plugins = useResource("installed", () => api.installedPlugins());
  const { data: manifests = [] } = useResource("manifests", () => api.pluginManifests());
  const [toInstall, setToInstall] = useState<Entry>();
  const [toUninstall, setToUninstall] = useState<string>();

  const refresh = (text: string) => {
    notify(text);
    marketplace.reload();
    plugins.reload();
  };
  const uninstall = async (name: string) => {
    await api.uninstallPlugin(name);
    setToUninstall(undefined);
    refresh(t("{name} is uninstalled.", { name }));
  };

  const isOff = marketplace.error instanceof ApiError && marketplace.error.status === NO_MARKETPLACE;
  const isLoading = !plugins.data || !(marketplace.data || marketplace.error);
  const { installed, available } = entriesOf(plugins.data ?? [], marketplace.data ?? []);

  return (
    <>
      <PageHeader title={t("Marketplace")} />
      <p className="summary">
        {t(
          "The control plane checks the signature of a plugin, then gives it to the gateways, which load it without a restart.",
        )}
      </p>
      {plugins.error && <ErrorNotice error={plugins.error} />}
      {marketplace.error && isOff && <Notice tone="neutral">{explain(marketplace.error.message)}</Notice>}
      {marketplace.error && !isOff && <ErrorNotice error={marketplace.error} />}
      {isLoading && !plugins.error && <Loading />}
      {!isLoading && installed.length + available.length > 0 && (
        <MarketplaceTable
          installed={installed}
          available={available}
          bundled={new Map(manifests.map(({ name, version }) => [name, version]))}
          onInstall={setToInstall}
          onUninstall={setToUninstall}
        />
      )}
      {marketplace.data?.length === 0 && installed.length === 0 && (
        <div className="empty">
          <h2>{t("The marketplace has no plugin yet")}</h2>
          <p>{t("The image of the gateways already holds the official ones.")}</p>
        </div>
      )}
      {toInstall?.offer && (
        <InstallDialog
          offer={toInstall.offer}
          current={toInstall.installed?.version}
          onInstalled={({ name, version }) => {
            setToInstall(undefined);
            refresh(
              t("{name} {version} is installed. The gateways load it within seconds.", { name, version }),
            );
          }}
          onClose={() => setToInstall(undefined)}
        />
      )}
      {toUninstall && (
        <DeleteDialog
          name={toUninstall}
          title={t("Uninstall {name}?", { name: toUninstall })}
          action={t("Uninstall")}
          consequence={t(
            "The gateways forget it. If their image holds this plugin, they use that version again.",
          )}
          onDelete={() => uninstall(toUninstall)}
          onClose={() => setToUninstall(undefined)}
        />
      )}
    </>
  );
}
