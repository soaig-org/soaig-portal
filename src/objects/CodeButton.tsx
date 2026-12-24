import { useState } from "react";
import type { Kind, ObjectDocument } from "../api/types";
import { useI18n } from "../i18n";
import { CopyButton } from "../ui/CopyButton";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { PageActions } from "../ui/PageActions";
import { toCurl, toYaml } from "./document";
import { highlight } from "./highlight";

interface CodeProps {
  workspace: string;
  kind: Kind;
  document: ObjectDocument;
}

/** Opens what the form does as code, from the header of the page. */
export function CodeButton(props: CodeProps) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <PageActions>
        <button type="button" className="button" onClick={() => setIsOpen(true)}>
          <Icon name="code" /> {t("Code")}
        </button>
      </PageActions>
      {isOpen && <CodeDialog {...props} onClose={() => setIsOpen(false)} />}
    </>
  );
}

/** To do the same from Git or from a script. */
function CodeDialog({ workspace, kind, document, onClose }: CodeProps & { onClose(): void }) {
  const { t } = useI18n();
  const [format, setFormat] = useState<"yaml" | "curl">("yaml");
  const code = format === "yaml" ? toYaml(kind, document) : toCurl(workspace, kind, document);
  return (
    <Dialog title={t("The same in code")} onClose={onClose}>
      <div className="code terminal">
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
      </div>
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t("Close")}
        </button>
      </div>
    </Dialog>
  );
}
