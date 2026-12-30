import { useId } from "react";

interface PemFieldProps {
  label: string;
  fileLabel: string;
  help: string;
  value: string;
  optional?: boolean;
  onChange(value: string): void;
}

/** A text to paste, or to read from a file. */
export function PemField({ label, fileLabel, help, value, optional = false, onChange }: PemFieldProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        aria-describedby={`${id}-help`}
        required={!optional}
        rows={4}
        spellCheck={false}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        type="file"
        aria-label={fileLabel}
        accept=".pem,.crt,.cer,.key,.crl"
        onChange={async (e) => onChange((await e.target.files?.[0]?.text()) ?? "")}
      />
      <p id={`${id}-help`} className="hint">
        {help}
      </p>
    </div>
  );
}
