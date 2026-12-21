import { type InputHTMLAttributes, type KeyboardEvent, useState } from "react";
import { useI18n } from "../i18n";
import { Icon } from "../ui/Icon";

interface ListInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: string[];
  onChange(value: string[] | undefined): void;
}

/** Edits a list of short texts. Enter, a comma or leaving the field adds what was typed. */
export function ListInput({ value, onChange, required, ...attributes }: ListInputProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState("");

  const change = (next: string[]) => onChange(next.length > 0 ? next : undefined);

  const add = () => {
    const added = draft
      .split(/[\s,]+/)
      .filter((item, i, all) => item && !value.includes(item) && all.indexOf(item) === i);
    if (added.length > 0) change([...value, ...added]);
    setDraft("");
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if ((event.key === "Enter" && draft) || event.key === ",") {
      event.preventDefault();
      add();
    } else if (event.key === "Backspace" && !draft && value.length > 0) {
      change(value.slice(0, -1));
    }
  };

  return (
    <div className="list-input">
      {value.map((item) => (
        <span key={item} className="chip">
          {item}
          <button
            type="button"
            aria-label={t("Remove {name}", { name: item })}
            onClick={() => change(value.filter((other) => other !== item))}
          >
            <Icon name="close" />
          </button>
        </span>
      ))}
      <input
        {...attributes}
        type="text"
        autoComplete="off"
        spellCheck={false}
        required={required && value.length === 0}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={add}
      />
    </div>
  );
}
