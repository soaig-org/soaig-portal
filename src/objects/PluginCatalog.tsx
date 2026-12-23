import type { PluginManifest } from "../api/types";
import { useI18n } from "../i18n";
import { PluginLogo } from "../ui/PluginLogo";

interface PluginCatalogProps {
  manifests: PluginManifest[];
  onChoose(plugin: string): void;
}

/** The plugins that the gateways can run, by category. */
export function PluginCatalog({ manifests, onChoose }: PluginCatalogProps) {
  const { t } = useI18n();
  const categories = Map.groupBy(manifests, ({ category }) => category ?? "other");
  return [...categories].map(([category, plugins]) => (
    <section key={category} className="catalog">
      <h2>{t(category)}</h2>
      <div className="cards">
        {plugins.map(({ name, version, author, summary }) => (
          <button key={name} type="button" className="card" onClick={() => onChoose(name)}>
            <PluginLogo plugin={name} />
            <strong>{name}</strong>
            {summary && <span>{t(summary)}</span>}
            <small>{[version, author].filter(Boolean).join(" · ")}</small>
          </button>
        ))}
      </div>
    </section>
  ));
}
