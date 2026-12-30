import type { SelectHTMLAttributes } from "react";
import type { JsonSchema } from "../api/types";
import { useI18n } from "../i18n";
import { readChoice } from "./schema";

interface ChoiceInputProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "value" | "onChange"> {
  schema: JsonSchema;
  value: string;
  onChange(value: string | undefined): void;
}

/** A list in plain words. Some choices take a name, such as the one of a header. */
export function ChoiceInput({ schema, value, onChange, required, ...attributes }: ChoiceInputProps) {
  const { t } = useI18n();
  const { choice, name } = readChoice(schema, value);
  return (
    <div className="choice">
      <select
        {...attributes}
        required={required}
        value={choice?.value ?? value}
        onChange={(e) => onChange(e.target.value || undefined)}
      >
        {schema.default === undefined && <option value="">{required ? t("Choose…") : t("None")}</option>}
        {/* A value that the list does not have stays visible. */}
        {!choice && value && <option>{value}</option>}
        {schema["x-soaig-choices"]?.map((one) => (
          <option key={one.value} value={one.value}>
            {t(one.label)}
          </option>
        ))}
      </select>
      {choice?.name && (
        <input
          type="text"
          aria-label={t(choice.name)}
          placeholder={t(choice.name)}
          autoComplete="off"
          spellCheck={false}
          value={name}
          onChange={(e) => onChange(e.target.value ? `${choice.value}:${e.target.value}` : choice.value)}
        />
      )}
    </div>
  );
}
