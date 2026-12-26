import { useEffect, useState } from "react";
import { useApi } from "../api/session";
import type { ServiceActivity } from "../api/types";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { focusTitle } from "../app/useArrival";
import { useI18n } from "../i18n";
import { CopyButton } from "../ui/CopyButton";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { TextField } from "../ui/TextField";
import { useWorkspaceHosts } from "../workspaces/WorkspacesProvider";
import { type Published, toCall } from "./publish";

const PERIOD = 2_000;

interface FirstCallProps {
  workspace: string;
  published: Published;
}

/** How to call the API, then what happened to the first call. */
export function FirstCall({ workspace, published }: FirstCallProps) {
  const { t } = useI18n();
  const { name, key, answer } = published;
  const host = useWorkspaceHosts(workspace)?.[0];
  // The control plane does not know how people reach the gateways: this is the port of the quick start.
  const [gateway, setGateway] = useState(host ? `https://${host}` : `http://${location.hostname}:8000`);
  const call = toCall(gateway, published);
  // It replaces the form that had the focus, at the same address.
  useEffect(focusTitle, []);
  return (
    <>
      {key && (
        <section>
          <h2>{t("Copy this key now")}</h2>
          <p>{t("Soaig only keeps a hash of it: nobody will be able to read it again.")}</p>
          <p className="secret">
            <code>{key}</code>
            <CopyButton text={key} />
          </p>
        </section>
      )}
      <section className="small-form">
        <h2>{t("Call it")}</h2>
        <TextField label={t("Address of the gateways")} type="url" value={gateway} onChange={setGateway} />
        <p className="secret">
          <code>{call}</code>
          <CopyButton text={call} />
        </p>
        {answer ? (
          <p>
            {t("The answer is:")} <code>{answer}</code>
          </p>
        ) : (
          <Watch workspace={workspace} name={name} />
        )}
      </section>
      <p className="after-form">
        <Link to={{ page: "edit", workspace, kind: "services", name }} className="button">
          {t("See its settings")}
        </Link>
      </p>
    </>
  );
}

function Watch({ workspace, name }: { workspace: string; name: string }) {
  const { t } = useI18n();
  const { activity, error } = useFirstCall(workspace, name);
  if (error) return <ErrorNotice error={error} />;
  return (
    <div role="status">
      {!activity && <p className="hint">{t("Waiting for the first call…")}</p>}
      {activity?.state === "ok" && <Notice tone="good" title={t("The first call arrived.")} />}
      {activity && activity.state !== "ok" && (
        <Notice tone="warning" title={t("The first call arrived, but the API does not answer well.")}>
          {t("Status {status}. Check the address of the API: the gateways must reach it.", {
            status: activity.last_error_status ?? 502,
          })}
        </Notice>
      )}
    </div>
  );
}

/** Looks until the gateways report a call. They only do for an API that they call, not for a sample. */
function useFirstCall(workspace: string, name: string): { activity?: ServiceActivity; error?: Error } {
  const api = useApi();
  const { data, error, reload } = useResource("activity", () => api.activity());
  const activity = data?.services.find(
    (service) => service.workspace === workspace && service.name === name && service.requests > 0,
  );
  const settled = activity?.state === "ok";
  useEffect(() => {
    if (settled) return;
    const timer = setInterval(reload, PERIOD);
    return () => clearInterval(timer);
  }, [settled, reload]);
  return { activity, error };
}
