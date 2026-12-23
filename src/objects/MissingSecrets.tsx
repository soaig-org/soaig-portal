import { useEffect } from "react";
import { useApi } from "../api/session";
import type { ObjectDocument } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { Notice } from "../ui/Feedback";

const PERIOD = 5_000;

interface Props {
  workspace: string;
  /** Settings of a plugin, to only tell about the files that they name. */
  config?: ObjectDocument;
}

/** Tells which files of keys the gateways do not find, and where they look for them. */
export function MissingSecrets({ workspace, config }: Props) {
  const { t } = useI18n();
  const api = useApi();
  const { data, reload } = useResource("missing secrets", () => api.activity());
  useEffect(() => {
    const timer = setInterval(reload, PERIOD);
    return () => clearInterval(timer);
  }, [reload]);

  const settings = JSON.stringify(config);
  const files = (data?.missing_secrets ?? [])
    .filter((secret) => secret.workspace === workspace)
    .filter(({ name }) => !settings || settings.includes(JSON.stringify(name)));
  if (files.length === 0) return null;
  return (
    <Notice tone="warning" title={t("A key is missing on the gateways")}>
      {t("Write each key alone in its file, on every gateway. It is read within 10 seconds.")}
      <ul>
        {files.map(({ name }) => (
          <li key={name}>
            <code>{`$SOAIG_SECRETS_DIR/${workspace}/${name}`}</code>
          </li>
        ))}
      </ul>
    </Notice>
  );
}
