import { useState } from "react";
import { useApi } from "../api/session";
import type { Certificate, CertificatePurpose } from "../api/types";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { PemField } from "./PemField";

interface CertificateDialogProps {
  workspace: string;
  /** The one to replace, if any. */
  replaced?: Certificate;
  /** Whether the workspace has domains to serve. */
  hasDomains: boolean;
  onSaved(name: string): void;
  onClose(): void;
}

/** Sends a certificate and its private key, which never comes back. */
export function CertificateDialog(props: CertificateDialogProps) {
  const { workspace, replaced, hasDomains, onSaved, onClose } = props;
  const { t } = useI18n();
  const api = useApi();
  const [name, setName] = useState(replaced?.name ?? "");
  const [purpose, setPurpose] = useState<CertificatePurpose>(
    replaced?.purpose ?? (hasDomains ? "server" : "client"),
  );
  const [certificate, setCertificate] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const { onSubmit, error, busy } = useSubmit(async () => {
    await api.saveCertificate(workspace, name, { purpose, certificate, private_key: privateKey });
    onSaved(name);
  });

  const title = replaced ? t("Replace {name}", { name: replaced.name }) : t("Add a certificate");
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
        {!replaced && hasDomains && (
          <Alternatives<CertificatePurpose>
            legend={t("What it is for")}
            value={purpose}
            onChange={setPurpose}
            options={[
              {
                value: "server",
                label: t("The domains of this workspace"),
                help: t("The gateways show it to the clients that call these domains."),
              },
              {
                value: "client",
                label: t("The services that check their clients"),
                help: t("The gateways show it to the services that name it, for mutual TLS."),
              },
            ]}
          />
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
