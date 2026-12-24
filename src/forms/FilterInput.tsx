import { type TextareaHTMLAttributes, useEffect, useId, useState } from "react";
import { useApi } from "../api/session";
import type { FilterOutcome } from "../api/types";
import { useI18n } from "../i18n";

/** Long enough to not run each letter of a word. */
const DELAY = 400;

interface FilterInputProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange"> {
  value: string;
  onChange(value: string | undefined): void;
}

/** Edits a filter of jq, and runs it on an example. Only the filter is kept. */
export function FilterInput({ value, onChange, ...attributes }: FilterInputProps) {
  const { t } = useI18n();
  const id = useId();
  const [example, setExample] = useState("");
  const trial = useTrial(value, example);
  return (
    <div className="filter">
      <textarea
        {...attributes}
        aria-describedby={`${attributes["aria-describedby"]} ${id}-state`}
        rows={8}
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value || undefined)}
      />
      <p id={`${id}-state`} role="status" className={trial?.problem ? "problem" : "hint"}>
        {value && <FilterState trial={trial} />}
      </p>
      <div className="filter-trial">
        <div className="field">
          <label htmlFor={`${id}-example`}>
            {t("Example")}
            <span className="optional"> {t("not saved")}</span>
          </label>
          <textarea
            id={`${id}-example`}
            rows={8}
            spellCheck={false}
            placeholder='{ "id": 42 }'
            value={example}
            onChange={(e) => setExample(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-result`}>{t("Result")}</label>
          <textarea id={`${id}-result`} rows={8} readOnly value={trial?.outcome?.output ?? ""} />
        </div>
      </div>
    </div>
  );
}

function FilterState({ trial }: { trial?: Trial }) {
  const { t, explain } = useI18n();
  if (!trial) return t("Checking…");
  const { problem, outcome } = trial;
  if (!problem) return outcome?.output === undefined ? t("The filter is valid.") : t("The filter works.");
  const message = explain(problem);
  const { line = 0, column = 0 } = outcome?.error ?? {};
  if (line) return t("Line {line}, column {column}: {message}", { line, column, message });
  if (outcome?.error?.source === "input") return t("The example is not valid JSON: {message}", { message });
  return message;
}

interface Trial {
  filter: string;
  example: string;
  outcome?: FilterOutcome;
  /** What the filter, the example or the control plane has against it. */
  problem?: string;
}

/** Runs the filter once its author stops typing. Returns nothing until the answer for these very texts. */
function useTrial(filter: string, example: string): Trial | undefined {
  const api = useApi();
  const [last, setLast] = useState<Trial>();
  useEffect(() => {
    if (!filter) return;
    let current = true;
    const finish = (trial: Pick<Trial, "outcome" | "problem">) =>
      current && setLast({ filter, example, ...trial });
    const timer = setTimeout(() => {
      api.tryFilter(filter, example.trim() ? example : undefined).then(
        (outcome) => finish({ outcome, problem: outcome.error?.message }),
        (error: Error) => finish({ problem: error.message }),
      );
    }, DELAY);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [api, filter, example]);
  return last?.filter === filter && last.example === example ? last : undefined;
}
