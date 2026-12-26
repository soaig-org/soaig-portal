import { useState } from "react";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { Icon } from "../ui/Icon";
import { focusTitle } from "./useArrival";

const CLOSED_KEY = "soaig.closed-release";

/** Announces a newer Soaig. Once closed, it only comes back for the version after this one. */
export function ReleaseBanner() {
  const { t } = useI18n();
  const release = useFleet().gateways?.newer_release;
  const [closed, setClosed] = useState(() => localStorage.getItem(CLOSED_KEY));
  if (!release || release.version === closed) return null;

  const close = () => {
    localStorage.setItem(CLOSED_KEY, release.version);
    setClosed(release.version);
    focusTitle();
  };
  return (
    <aside className="release-banner" aria-label={t("New version")}>
      <p>
        <strong>{t("Soaig {version} is available.", { version: release.version })}</strong>{" "}
        <a href={release.url} target="_blank" rel="noreferrer">
          {t("Read the release notes")}
        </a>
      </p>
      <button
        type="button"
        className="icon-button"
        aria-label={t("Close")}
        title={t("Close")}
        onClick={close}
      >
        <Icon name="close" />
      </button>
    </aside>
  );
}
