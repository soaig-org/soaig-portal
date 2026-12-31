import { useState } from "react";
import type { Kind, ObjectDocument } from "../api/types";
import { useI18n } from "../i18n";
import { CodeSamples } from "../ui/CodeSamples";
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
  const [yaml, curl] = [toYaml(kind, document), toCurl(workspace, kind, document)];
  return (
    <Dialog title={t("The same in code")} isBare onClose={onClose}>
      <CodeSamples
        samples={[
          { label: "YAML", code: yaml, content: highlight(yaml) },
          { label: "curl", code: curl, content: highlight(curl) },
        ]}
      />
    </Dialog>
  );
}
