import { useState } from "react";
import { ApiError } from "../api/client";
import { useApi } from "../api/session";
import type { StatusPage } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { CopyButton } from "../ui/CopyButton";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { useToast } from "../ui/Toast";
import { StatusPageForm } from "./StatusPageForm";

/** The public page that tells the state of some services of a workspace, without signing in. */
export function StatusPageTab({ workspace }: { workspace: string }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { data, error, reload } = useResource(`status page of ${workspace}`, async () => {
    const [page, services] = await Promise.all([
      api.statusPage(workspace).catch(noneYet),
      api.list(workspace, "services"),
    ]);
    return { page, services: services.map(({ name }) => name) };
  });

  const saved = () => {
    reload();
    notify(t("The status page is published."));
  };
  return (
    <>
      <p className="summary">
        {t(
          "A public page with the state of the services that you choose, their availability and their outages over 30 days. It never shows addresses, traffic or attacks.",
        )}
      </p>
      {error && <ErrorNotice error={error} />}
      {!data && !error && <Loading />}
      {data?.page && <PublishedPage workspace={workspace} page={data.page} onClosed={reload} />}
      {data && <StatusPageForm key={data.page?.path} workspace={workspace} {...data} onSaved={saved} />}
    </>
  );
}

function noneYet(error: unknown): undefined {
  if (error instanceof ApiError && error.status === 404) return undefined;
  throw error;
}

interface PublishedPageProps {
  workspace: string;
  page: StatusPage;
  onClosed(): void;
}

/** The link of the page, and the way to make it stop. */
function PublishedPage({ workspace, page, onClosed }: PublishedPageProps) {
  const { t } = useI18n();
  const api = useApi();
  const [isClosing, setIsClosing] = useState(false);
  const url = location.origin + page.path;

  const close = async () => {
    await api.deleteStatusPage(workspace);
    setIsClosing(false);
    onClosed();
  };
  return (
    <section className="published-page">
      {!page.enabled && (
        <Notice tone="warning" title={t("The page does not answer for now.")}>
          {t("Set SOAIG_MONITORING=on on the control plane, so that it looks for outages.")}
        </Notice>
      )}
      <h2>{t("Link to share")}</h2>
      <p className="secret">
        <a href={url} target="_blank" rel="noreferrer">
          {url}
        </a>
        <CopyButton text={url} />
      </p>
      <p className="hint">{t("Anybody who has this link reads the page, without signing in.")}</p>
      <button type="button" className="button danger" onClick={() => setIsClosing(true)}>
        {t("Delete the page")}
      </button>
      {isClosing && (
        <DeleteDialog
          name={t("the status page")}
          consequence={t("Its link never works again. If you publish a page later, it gets another link.")}
          onDelete={close}
          onClose={() => setIsClosing(false)}
        />
      )}
    </section>
  );
}
