import { type TextareaHTMLAttributes, useState } from "react";
import { useI18n } from "../i18n";

interface JsonInputProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange"> {
  value: unknown;
  onChange(value: unknown): void;
}

/** Edits a value that has no control of its own. */
export function JsonInput({ value, onChange, placeholder = "JSON", ...attributes }: JsonInputProps) {
  const { t } = useI18n();
  const [text, setText] = useState(value === undefined ? "" : JSON.stringify(value, null, 2));
  return (
    <textarea
      {...attributes}
      rows={5}
      spellCheck={false}
      placeholder={placeholder}
      value={text}
      onChange={(e) => {
        const { value: next } = e.target;
        setText(next);
        try {
          onChange(next.trim() ? JSON.parse(next) : undefined);
          e.target.setCustomValidity("");
        } catch {
          // The browser refuses to send the form and shows this message.
          e.target.setCustomValidity(t("This is not valid JSON."));
        }
      }}
    />
  );
}
