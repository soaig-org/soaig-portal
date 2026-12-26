import { useId, useState } from "react";
import { useApi } from "../api/session";
import { useI18n } from "../i18n";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";

interface CertificateDialogProps {
  workspace: string;
  /** The one to replace, or empty for a new one. */
  name: string;
  onSaved(name: string): void;
  onClose(): void;
}

/** Sends a certificate and its private key, which never comes back. */
export function CertificateDialog({ workspace, name: replaced, onSaved, onClose }: CertificateDialogProps) {
  const { t } = useI18n();
  const api = useApi();
  const [name, setName] = useState(replaced);
  const [certificate, setCertificate] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const { onSubmit, error, busy } = useSubmit(async () => {
    await api.saveCertificate(workspace, name, { certificate, private_key: privateKey });
    onSaved(name);
  });

  const title = replaced ? t("Replace {name}", { name: replaced }) : t("Add a certificate");
  return (
    // A click beside it would lose what was pasted.
    <Dialog title={title} onClose={onClose} closesOutside={false}>
      <form className="small-form" onSubmit={onSubmit}>
        {error && <ErrorNotice error={error} />}
        {window.isSecureContext === false && (
          <Notice tone="warning" title={t("This page is not in HTTPS.")}>
            {t("The control plane refuses a private key that crosses the network in clear.")}
          </Notice>
        )}
        {!replaced && (
          <TextField label={t("Name")} required autoComplete="off" value={name} onChange={setName} />
        )}
        <PemField
          label={t("Certificate")}
          fileLabel={t("Certificate file")}
          help={t("In PEM, followed by the ones of its authority.")}
          value={certificate}
          onChange={setCertificate}
        />
        <PemField
          label={t("Private key")}
          fileLabel={t("Private key file")}
          help={t("In PEM, without a password. It is encrypted, and never shown again.")}
          value={privateKey}
          onChange={setPrivateKey}
        />
        <div className="actions">
          <button type="button" className="button" onClick={onClose}>
            {t("Cancel")}
          </button>
          <button type="submit" className="button primary" aria-disabled={busy}>
            {t("Save")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

interface PemFieldProps {
  label: string;
  fileLabel: string;
  help: string;
  value: string;
  onChange(value: string): void;
}

/** A text to paste, or to read from a file. */
function PemField({ label, fileLabel, help, value, onChange }: PemFieldProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        aria-describedby={`${id}-help`}
        required
        rows={4}
        spellCheck={false}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        type="file"
        aria-label={fileLabel}
        accept=".pem,.crt,.cer,.key"
        onChange={async (e) => onChange((await e.target.files?.[0]?.text()) ?? "")}
      />
      <p id={`${id}-help`} className="hint">
        {help}
      </p>
    </div>
  );
}
