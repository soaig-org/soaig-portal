import type { ReactNode } from "react";
import { ApiError } from "../api/client";
import { useI18n } from "../i18n";
import type { Tone } from "./Badge";

export function Loading() {
  const { t } = useI18n();
  return (
    <p className="loading" role="status">
      {t("Loading…")}
    </p>
  );
}

/** Read out at once, unless it only informs. */
export function Notice({ tone, title, children }: { tone: Tone; title?: string; children?: ReactNode }) {
  return (
    <div className={`notice ${tone}`} role={tone === "neutral" ? undefined : "alert"}>
      {title && <strong>{title}</strong>}
      {children}
    </div>
  );
}

export function ReadOnlyNotice() {
  const { t } = useI18n();
  return <Notice tone="neutral">{t("You may read this workspace, not change it.")}</Notice>;
}

/** Says what failed, with everything there is to fix. */
export function ErrorNotice({ error }: { error: Error }) {
  const { explain } = useI18n();
  const problems = error instanceof ApiError ? error.problems : [];
  return (
    <Notice tone="critical" title={explain(error.message)}>
      {problems.length > 0 && (
        <ul>
          {problems.map(({ entity, path, message }) => (
            <li key={`${entity} ${path} ${message}`}>
              {[entity, path].filter(Boolean).map((place) => (
                <code key={place}>{place}</code>
              ))}{" "}
              {explain(message)}
            </li>
          ))}
        </ul>
      )}
    </Notice>
  );
}
