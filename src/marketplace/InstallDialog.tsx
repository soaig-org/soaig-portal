import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { InstalledPlugin, OfferedPlugin } from "../api/types";
import { useI18n } from "../i18n";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { useSubmit } from "../ui/useSubmit";
import { usableVersions } from "./versions";

interface InstallDialogProps {
  offer: OfferedPlugin;
  /** The installed version, if any. The one of the image can be installed too: an update may drop it. */
  installed?: string;
  /** Whether the gateways already have it, installed or in their image. */
  isPresent: boolean;
  onInstalled(plugin: InstalledPlugin): void;
  onClose(): void;
}

/** Chooses a version among those that work here. What refuses it is shown, and nothing changes. */
export function InstallDialog({ offer, installed, isPresent, onInstalled, onClose }: InstallDialogProps) {
  const { t } = useI18n();
  const api = useApi();
  const versionId = useId();
  const { name, third_party } = offer;
  const versions = usableVersions(offer);
  const [version, setVersion] = useState(versions[0]?.version ?? "");
  const { onSubmit, error, busy } = useSubmit(async () =>
    onInstalled(await api.installPlugin(name, version)),
  );

  return (
    <Dialog
      title={isPresent ? t("Change version of {name}", { name }) : t("Install {name}", { name })}
      onClose={onClose}
    >
      <form className="install-form" onSubmit={onSubmit}>
        {third_party && (
          <Notice tone="warning">
            {t(
              "This plugin comes from a third party. Soaig is not responsible for its code, which sees all the traffic of the gateway. Install it only if you trust its author.",
            )}
          </Notice>
        )}
        <p>
          {isPresent
            ? t("What already uses this plugin runs the chosen version within seconds.")
            : t(
                "Every gateway receives it. It does nothing until a workspace, a service or a route uses it.",
              )}
        </p>
        <div className="field">
          <label htmlFor={versionId}>{t("Version")}</label>
          <select id={versionId} value={version} onChange={(e) => setVersion(e.target.value)}>
            {versions.map((offered) => (
              <option key={offered.version}>{offered.version}</option>
            ))}
          </select>
        </div>
        {error && <ErrorNotice error={error} />}
        <div className="actions">
          <button type="button" className="button" onClick={onClose}>
            {t("Cancel")}
          </button>
          <button
            type="submit"
            className="button primary"
            aria-disabled={busy}
            disabled={version === installed}
          >
            {isPresent ? t("Change version") : t("Install")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
