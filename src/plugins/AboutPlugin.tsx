import type { PluginManifest } from "../api/types";
import { useI18n } from "../i18n";

interface AboutPluginProps {
  plugin: Pick<PluginManifest, "name" | "description" | "issues">;
}

/** What a plugin says of itself, and where to report a problem with it. */
export function AboutPlugin({ plugin: { name, description, issues } }: AboutPluginProps) {
  const { t } = useI18n();
  return (
    <>
      {description && <p className="about-plugin">{t(description)}</p>}
      {/* The author wrote this address: no other scheme may run in the portal. */}
      {issues?.startsWith("https://") && (
        <p className="about-plugin">
          <a href={issues} target="_blank" rel="noreferrer">
            {t("Report a problem with {name}", { name })}
          </a>
        </p>
      )}
    </>
  );
}

/** The same, behind a click. Nothing when the plugin says nothing. */
export function MoreAboutPlugin({ plugin }: AboutPluginProps) {
  const { t } = useI18n();
  if (!plugin.description && !plugin.issues) return null;
  return (
    <details className="more-about-plugin">
      <summary>{t("More about {name}", { name: plugin.name })}</summary>
      <AboutPlugin plugin={plugin} />
    </details>
  );
}
