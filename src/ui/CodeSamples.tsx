import { type ReactNode, useState } from "react";
import { CopyButton } from "./CopyButton";

interface Sample {
  label: string;
  code: string;
  /** The code in colors. */
  content?: ReactNode;
}

/** The same thing in several languages, one at a time. */
export function CodeSamples({ samples }: { samples: [Sample, ...Sample[]] }) {
  const [chosen, setChosen] = useState(samples[0].label);
  const { code, content } = samples.find(({ label }) => label === chosen) ?? samples[0];
  return (
    <div className="code terminal">
      <div className="code-header">
        {samples.map(({ label }) => (
          <button
            key={label}
            type="button"
            className="tab"
            aria-pressed={label === chosen}
            onClick={() => setChosen(label)}
          >
            {label}
          </button>
        ))}
        <CopyButton text={code} />
      </div>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard must be able to scroll it */}
      <pre tabIndex={0}>{content ?? code}</pre>
    </div>
  );
}
