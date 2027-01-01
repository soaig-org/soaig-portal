import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { ApiError } from "../api/client";
import { useApi } from "../api/session";
import type { InstalledPlugin } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { useGatewayPlugins } from "../plugins/GatewayPlugins";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useToast } from "../ui/Toast";
import { CategoryFilter } from "./CategoryFilter";
import { InstallDialog } from "./InstallDialog";
import { InstallMissing } from "./InstallMissing";
import { MarketplaceTable } from "./MarketplaceTable";
import { ShareDialog } from "./ShareDialog";
import { UploadDialog } from "./UploadDialog";
import { aboutOf, currentOf, type Entry, entriesOf } from "./versions";

const NO_MARKETPLACE = 409;

/**
 * The plugins that the control plane gives to the gateways, and those that it can fetch. Everyone
 * may look at them, only an administrator changes something.
 */
export function MarketplacePage() {
  const { t, explain } = useI18n();
  const api = useApi();
  const { administrator } = useAccount();
  const notify = useToast();
  const { reload: reloadPlugins } = useGatewayPlugins();
  const marketplace = useResource("marketplace", () => api.marketplace());
  const plugins = useResource("installed", () => api.installedPlugins());
  const manifests = useResource("manifests", () => api.pluginManifests());
  const [wanted, setWanted] = useState<string>();
  const [toInstall, setToInstall] = useState<Entry>();
  /** The name of the plugin to replace, or nothing for the one of the file. */
  const [toSend, setToSend] = useState<{ replaced?: string }>();
  const [toShare, setToShare] = useState<InstalledPlugin>();
  const [toUninstall, setToUninstall] = useState<string>();

  const refresh = (text: string) => {
    notify(text);
    marketplace.reload();
    plugins.reload();
    manifests.reload();
    reloadPlugins();
  };
  const uninstall = async (name: string) => {
    await api.uninstallPlugin(name);
    setToUninstall(undefined);
    refresh(t("{name} is uninstalled.", { name }));
  };

  const isOff = marketplace.error instanceof ApiError && marketplace.error.status === NO_MARKETPLACE;
  const isLoading =
    !plugins.data || !(marketplace.data || marketplace.error) || !(manifests.data || manifests.error);
  const missing = plugins.data?.missing ?? [];
  const { installed, available } = entriesOf(
    plugins.data?.items ?? [],
    marketplace.data ?? [],
    manifests.data ?? [],
  );
  const categoryOf = (entry: Entry) => aboutOf(entry)?.category || "other";
  const categories = [...installed, ...available].map(categoryOf);
  // Its last plugin may have gone.
  const chosen = wanted && categories.includes(wanted) ? wanted : undefined;
  const isShown = (entry: Entry) => !chosen || categoryOf(entry) === chosen;

  return (
    <>
      <PageHeader title={t("Marketplace")}>
        {administrator && (
          <button type="button" className="button" onClick={() => setToSend({})}>
            {t("Send a plugin")}
          </button>
        )}
      </PageHeader>
      <p className="summary">
        {t(
          "The control plane checks the signature of a plugin, then gives it to the gateways, which load it without a restart.",
        )}
      </p>
      {!administrator && <Notice tone="neutral">{t("Only an administrator installs plugins.")}</Notice>}
      {plugins.error && <ErrorNotice error={plugins.error} />}
      {manifests.error && <ErrorNotice error={manifests.error} />}
      {marketplace.error && isOff && <Notice tone="neutral">{explain(marketplace.error.message)}</Notice>}
      {marketplace.error && !isOff && <ErrorNotice error={marketplace.error} />}
      {isLoading && !plugins.error && <Loading />}
      {!isLoading && missing.length > 0 && (
        <InstallMissing
          missing={missing}
          offers={marketplace.data ?? []}
          editable={administrator}
          onInstalled={(names) => refresh(t("Installed: {names}.", { names: names.join(", ") }))}
        />
      )}
      {!isLoading && installed.length + available.length > 0 && (
        <>
          <CategoryFilter categories={categories} chosen={chosen} onChoose={setWanted} />
          <MarketplaceTable
            installed={installed.filter(isShown)}
            available={available.filter(isShown)}
            actions={
              administrator
                ? {
                    onInstall: setToInstall,
                    onReplace: (replaced) => setToSend({ replaced }),
                    onShare: setToShare,
                    onUninstall: setToUninstall,
                  }
                : undefined
            }
          />
        </>
      )}
      {marketplace.data?.length === 0 && plugins.data?.items.length === 0 && (
        <div className="empty">
          <h2>{t("The marketplace has no plugin yet")}</h2>
          <p>{t("The image of the gateways holds the essential ones.")}</p>
        </div>
      )}
      {toInstall?.offer && (
        <InstallDialog
          offer={toInstall.offer}
          installed={toInstall.installed?.version}
          isPresent={Boolean(currentOf(toInstall))}
          onInstalled={({ name, version }) => {
            setToInstall(undefined);
            refresh(
              t("{name} {version} is installed. The gateways load it within seconds.", { name, version }),
            );
          }}
          onClose={() => setToInstall(undefined)}
        />
      )}
      {toSend && (
        <UploadDialog
          uploaded={installed.flatMap(({ installed }) => (installed?.uploaded_by ? installed : []))}
          replaced={toSend.replaced}
          onSent={({ name, version }) => {
            setToSend(undefined);
            refresh(
              t("{name} {version} is sent. The gateways that use it load it within seconds.", {
                name,
                version,
              }),
            );
          }}
          onClose={() => setToSend(undefined)}
        />
      )}
      {toShare && (
        <ShareDialog
          plugin={toShare}
          onShared={() => {
            setToShare(undefined);
            refresh(t("{name} is saved.", { name: toShare.name }));
          }}
          onClose={() => setToShare(undefined)}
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
