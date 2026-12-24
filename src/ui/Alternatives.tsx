import { useId } from "react";

interface AlternativesProps<Value extends string> {
  legend: string;
  options: { value: Value; label: string; help: string }[];
  value: Value;
  onChange(value: Value): void;
}

/** A choice between options that each need a sentence. */
export function Alternatives<Value extends string>(props: AlternativesProps<Value>) {
  const { legend, options, value: chosen, onChange } = props;
  const id = useId();
  return (
    <fieldset className="field alternatives">
      <legend>{legend}</legend>
      {options.map(({ value, label, help }) => (
        <div key={value}>
          <label className="check">
            <input
              type="radio"
              name={id}
              aria-describedby={`${id}-${value}`}
              checked={chosen === value}
              onChange={() => onChange(value)}
            />
            {label}
          </label>
          <p id={`${id}-${value}`} className="hint">
            {help}
          </p>
        </div>
      ))}
    </fieldset>
  );
}
