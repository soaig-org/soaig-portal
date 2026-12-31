import type { ReactNode } from "react";
import type { NewKeyPair } from "../api/types";
import { useI18n } from "../i18n";
import { CopyButton } from "../ui/CopyButton";
import { saveFile } from "../ui/saveFile";

interface KeyFileProps {
  /** Without its extension. */
  name: string;
  pair: NewKeyPair;
  /** What the file is, when the owner of the certificate kept its key. */
  withoutKey: string;
  onClose(): void;
  /** How to use it. */
  children: ReactNode;
}

/** A new certificate, with its private key if Soaig created it. This is the only time that it is shown. */
export function KeyFile({ name, pair, withoutKey, onClose, children }: KeyFileProps) {
  const { t } = useI18n();
  const file = `${name}.pem`;
  const content = `${pair.certificate}${pair.private_key ?? ""}`;
  return (
    <>
      <p>
        {pair.private_key
          ? t(
              "This file holds the certificate and its private key. Soaig does not keep the key: nobody will be able to read it again.",
            )
          : withoutKey}
      </p>
      <div className="actions">
        <CopyButton text={content} />
        <button
          type="button"
          className="button"
          onClick={() => saveFile(file, new Blob([content], { type: "application/x-pem-file" }))}
        >
          {t("Download {name}", { name: file })}
        </button>
      </div>
      {children}
      <div className="actions">
        <button type="button" className="button primary" onClick={onClose}>
          {t("I have saved it")}
        </button>
      </div>
    </>
  );
}
