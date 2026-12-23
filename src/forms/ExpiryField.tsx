import { type ReactNode, useId, useState } from "react";
import { useI18n } from "../i18n";
import { inMonths, toLocalInput } from "./dates";

const DURATIONS = [
  { months: 1, label: "1 month" },
  { months: 3, label: "3 months" },
  { months: 6, label: "6 months" },
];

/** A number of months, no end, or a date to type. */
type Choice = number | "never" | "custom";

interface ExpiryFieldProps {
  label: string;
  /** Without it, what expires has no end. */
  value?: string;
  onChange(value?: string): void;
  /** Something that must expire is not offered to last forever. */
  required?: boolean;
  /** The last date allowed. */
  max?: string;
  /** What the field starts with, when the value comes from one of the durations. */
  months?: number;
  invalid?: boolean;
  /** Identifier of the notes. */
  describedBy?: string;
  children?: ReactNode;
}

/** Chooses when something expires: usually in a few months, or on a precise date. */
export function ExpiryField({ label, value, onChange, required, max, months, ...props }: ExpiryFieldProps) {
  const { t, date } = useI18n();
  const name = useId();
  const [choice, setChoice] = useState<Choice>(months ?? (value ? "custom" : "never"));

  const choose = (next: Choice) => {
    setChoice(next);
    if (next === "never") onChange(undefined);
    else if (next === "custom") onChange(value ?? inMonths(1));
    else onChange(inMonths(next));
  };
  const option = (id: Choice, text: string) => (
    <label key={id}>
      <input type="radio" name={name} checked={choice === id} onChange={() => choose(id)} />
      {t(text)}
    </label>
  );

  return (
    <fieldset className="field" aria-describedby={props.describedBy}>
      <legend>{t(label)}</legend>
      <div className="durations">
        {DURATIONS.map(({ months: count, label: text }) => option(count, text))}
        {!required && option("never", "Never")}
        {option("custom", "Custom")}
      </div>
      {choice === "custom" && (
        <input
          type="datetime-local"
          aria-label={t("Expiry date")}
          aria-invalid={props.invalid || undefined}
          required
          max={max && toLocalInput(max)}
          value={value ? toLocalInput(value) : ""}
          onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : undefined)}
        />
      )}
      {typeof choice === "number" && value && (
        <p className="hint">{t("Until {date}", { date: date(value) })}</p>
      )}
      {props.children}
    </fieldset>
  );
}
