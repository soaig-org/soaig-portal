import { useId } from "react";
import { useI18n } from "../i18n";
import type { Placement } from "./formSchema";

interface Props {
  value: Placement;
  onChange(value: Placement): void;
}

/** Asks where a plugin runs, when it can also have paths of its own. */
export function PlacementField({ value, onChange }: Props) {
  const { t } = useI18n();
  const id = useId();
  const option = (placement: Placement, label: string, help: string) => (
    <div>
      <label className="check">
        <input
          type="radio"
          name={id}
          aria-describedby={`${id}-${placement}`}
          checked={value === placement}
          onChange={() => onChange(placement)}
        />
        {label}
      </label>
      <p id={`${id}-${placement}`} className="hint">
        {help}
      </p>
    </div>
  );
  return (
    <fieldset className="field alternatives placement">
      <legend>{t("Where it answers")}</legend>
      {option(
        "paths",
        t("On its own paths"),
        t("Nothing else to create: Soaig adds the route, the services and the protection by key."),
      )}
      {option(
        "objects",
        t("On a service that you created"),
        t("For a server of your own, or for settings that differ from one consumer to another."),
      )}
    </fieldset>
  );
}
