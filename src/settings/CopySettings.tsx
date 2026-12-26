import { useState } from "react";
import { useI18n } from "../i18n";
import { CopyButton } from "../ui/CopyButton";
import { Dialog } from "../ui/Dialog";

/** Copies every setting. Without access to the clipboard, shows them to be selected. */
export function CopySettings({ json }: { json: string }) {
  const { t } = useI18n();
  const [isShown, setIsShown] = useState(false);
  return (
    <>
      <CopyButton text={json} label={t("Copy as JSON")} onFailure={() => setIsShown(true)} />
      {isShown && (
        <Dialog title={t("Select the text to copy it")} onClose={() => setIsShown(false)}>
          <div className="code terminal">
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard must be able to scroll it */}
            <pre tabIndex={0}>{json}</pre>
          </div>
          <div className="actions">
            <button type="button" className="button" onClick={() => setIsShown(false)}>
              {t("Close")}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
