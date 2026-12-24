import { useId } from "react";

interface LinesFieldProps {
  label: string;
  help: string;
  /** What the user typed. listOf reads it. */
  value: string;
  onChange(value: string): void;
}

/** A list of short values, one per line: easy to paste. */
export function LinesField({ label, help, value, onChange }: LinesFieldProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        aria-describedby={`${id}-help`}
        rows={4}
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <p id={`${id}-help`} className="hint">
        {help}
      </p>
    </div>
  );
}
