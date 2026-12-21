import { useState } from "react";
import type { Kind, ObjectDocument } from "../api/types";
import { useI18n } from "../i18n";
import { CopyButton } from "../ui/CopyButton";
import { toCurl, toYaml } from "./document";
import { highlight } from "./highlight";

interface CodePanelProps {
  workspace: string;
  kind: Kind;
  document: ObjectDocument;
}

/** Shows what the form does, to do the same from Git or from a script. */
export function CodePanel({ workspace, kind, document }: CodePanelProps) {
  const { t } = useI18n();
  const [format, setFormat] = useState<"yaml" | "curl">("yaml");
  const code = format === "yaml" ? toYaml(kind, document) : toCurl(workspace, kind, document);
  return (
    <aside className="code-panel terminal" aria-label={t("The same in code")}>
      <div className="code-header">
        {(["yaml", "curl"] as const).map((option) => (
          <button
            key={option}
            type="button"
            className="tab"
            aria-pressed={format === option}
            onClick={() => setFormat(option)}
          >
            {option === "yaml" ? "YAML" : "curl"}
          </button>
        ))}
        <CopyButton text={code} />
      </div>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard must be able to scroll it */}
      <pre tabIndex={0}>{highlight(code)}</pre>
    </aside>
  );
}
