import { useState } from "react";
import type { PluginManifest } from "../api/types";
import { useI18n } from "../i18n";
import { byCategory } from "../plugins/byCategory";
import { Alternatives } from "../ui/Alternatives";
import { PluginLogo } from "../ui/PluginLogo";

interface PluginChoiceProps {
  legend: string;
  manifests: PluginManifest[];
  /** Those that must stay. */
  used?: Set<string>;
  /** Null for all of them. */
  value: string[] | null;
  onChange(plugins: string[] | null): void;
}

/** Chooses the plugins that a workspace may use: all of them, or some. */
export function PluginChoice({ legend, manifests, used = new Set(), value, onChange }: PluginChoiceProps) {
  const { t } = useI18n();
  // Kept while "all" is chosen, for those who change their mind.
  const [chosen, setChosen] = useState(new Set([...(value ?? []), ...used]));
  const listOf = (names: Set<string>) => manifests.map(({ name }) => name).filter((name) => names.has(name));

  const toggle = (name: string, isChosen: boolean) => {
    const next = new Set(isChosen ? [...chosen, name] : [...chosen].filter((other) => other !== name));
    setChosen(next);
    onChange(listOf(next));
  };

  return (
    <>
      <Alternatives<"all" | "some">
        legend={legend}
        value={value ? "some" : "all"}
        onChange={(scope) => onChange(scope === "some" ? listOf(chosen) : null)}
        options={[
          { value: "all", label: t("All the plugins"), help: t("Those of the next versions too.") },
          {
            value: "some",
            label: t("Chosen plugins"),
            help: t("The editors of the workspace cannot configure the others."),
          },
        ]}
      />
      {value && (
        <fieldset className="field plugin-choice">
          <legend>{t("Plugins")}</legend>
          <div className="plugin-categories">
            {byCategory(manifests).map(([category, plugins]) => (
              <fieldset key={category}>
                <legend>{t(category)}</legend>
                {plugins.map(({ name }) => (
                  <label key={name} className="check">
                    <input
                      type="checkbox"
                      checked={chosen.has(name)}
                      disabled={used.has(name)}
                      onChange={(e) => toggle(name, e.target.checked)}
                    />
                    <PluginLogo plugin={name} />
                    <span>
                      {name}
                      {used.has(name) && <small>{t("In use")}</small>}
                    </span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
          {used.size > 0 && (
            <p className="hint">{t("To remove a plugin in use, first delete it from the workspace.")}</p>
          )}
        </fieldset>
      )}
    </>
  );
}
