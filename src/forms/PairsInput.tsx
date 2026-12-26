import { type InputHTMLAttributes, useRef, useState } from "react";
import type { JsonSchema } from "../api/types";
import { useI18n } from "../i18n";
import { Icon } from "../ui/Icon";

type Value = string | string[];

interface PairsInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  schema: JsonSchema;
  value: Record<string, Value>;
  onChange(value: Record<string, Value> | undefined): void;
}

interface Pair {
  id: number;
  name: string;
  text: string;
}

/** Edits names with a value, such as headers. When a name accepts several values, commas separate them. */
export function PairsInput({ schema, value, onChange, ...attributes }: PairsInputProps) {
  const { t } = useI18n();
  const several =
    typeof schema.additionalProperties === "object" && schema.additionalProperties.type === "array";
  const nextId = useRef(0);
  const newPair = (name = "", text = ""): Pair => ({ id: nextId.current++, name, text });
  // Rows that are not complete yet only exist here.
  const [pairs, setPairs] = useState(() => {
    const existing = Object.entries(value).map(([name, text]) => newPair(name, [text].flat().join(", ")));
    return existing.length > 0 ? existing : [newPair()];
  });

  const addButton = useRef<HTMLButtonElement>(null);
  const remove = (id: number) => {
    // The button that was pressed goes with its row: the focus must not be lost.
    addButton.current?.focus();
    update(pairs.filter((pair) => pair.id !== id));
  };

  const update = (next: Pair[]) => {
    setPairs(next);
    const entries = next
      .filter(({ name }) => name)
      .map(({ name, text }) => [name, several ? splitValues(text) : text] as const);
    onChange(entries.length > 0 ? Object.fromEntries(entries) : undefined);
  };
  const edit = (id: number, change: Partial<Pair>) =>
    update(pairs.map((pair) => (pair.id === id ? { ...pair, ...change } : pair)));

  return (
    <div className="pairs">
      {pairs.map((pair, index) => (
        <div key={pair.id} className="pair">
          <input
            {...(index === 0 && attributes)}
            type="text"
            placeholder={t("Name")}
            aria-label={index === 0 ? undefined : t("Name")}
            autoComplete="off"
            spellCheck={false}
            value={pair.name}
            onChange={(e) => edit(pair.id, { name: e.target.value })}
          />
          <input
            type="text"
            placeholder={several ? t("Values, separated by commas") : t("Value")}
            aria-label={t("Value")}
            autoComplete="off"
            spellCheck={false}
            value={pair.text}
            onChange={(e) => edit(pair.id, { text: e.target.value })}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={t("Remove row {number}", { number: index + 1 })}
            onClick={() => remove(pair.id)}
          >
            <Icon name="close" />
          </button>
        </div>
      ))}
      <button
        ref={addButton}
        type="button"
        className="button small"
        onClick={() => setPairs([...pairs, newPair()])}
      >
        <Icon name="plus" /> {t("Add")}
      </button>
    </div>
  );
}

/** A comma at the end does not add an empty value, which would match a header without content. */
const splitValues = (text: string) =>
  text
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
