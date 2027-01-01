import { useState } from "react";
import { useApi } from "../api/session";
import type { NewClientCertificate, Workspace } from "../api/types";
import { useI18n } from "../i18n";
import { CopyButton } from "../ui/CopyButton";
import { Dialog } from "../ui/Dialog";
import { TextField } from "../ui/TextField";
import { IssueForm } from "./IssueForm";
import { KeyFile } from "./KeyFile";

interface IssueDialogProps {
  workspace: Workspace;
  onCreated(): void;
  onClose(): void;
}

/** Creates the certificate of a client, then shows it with its private key, once. */
export function IssueDialog({ workspace, onCreated, onClose }: IssueDialogProps) {
  const { t } = useI18n();
  const [issued, setIssued] = useState<NewClientCertificate>();
  return (
    // A click beside it would lose the private key.
    <Dialog title={t("Create a certificate for a client")} onClose={onClose} closesOutside={false}>
      {issued ? (
        <NewCertificate issued={issued} host={workspace.hosts?.[0]} onClose={onClose} />
      ) : (
        <ClientForm
          workspace={workspace.name}
          onIssued={(certificate) => {
            setIssued(certificate);
            onCreated();
          }}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}

interface ClientFormProps {
  workspace: string;
  onIssued(certificate: NewClientCertificate): void;
  onClose(): void;
}

function ClientForm({ workspace, onIssued, onClose }: ClientFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const [name, setName] = useState("");
  return (
    <IssueForm
      days={90}
      hereHelp={t("You see it once, and give it to the client by a safe way.")}
      elsewhere={{
        label: t("Created by the client"),
        help: t("Safer: the client keeps its key, and sends you a certificate request (CSR)."),
      }}
      onCreate={async (life) => onIssued(await api.createClientCertificate(workspace, { name, ...life }))}
      onClose={onClose}
    >
      <TextField
        label={t("Name")}
        help={t("Who will use it. To renew a certificate, create another one with the same name.")}
        required
        autoComplete="off"
        value={name}
        onChange={setName}
      />
    </IssueForm>
  );
}

interface NewCertificateProps {
  issued: NewClientCertificate;
  /** A domain of the workspace, for the example. */
  host?: string;
  onClose(): void;
}

function NewCertificate({ issued, host = "example.com", onClose }: NewCertificateProps) {
  const { t } = useI18n();
  const { name, private_key: key } = issued;
  const command = `curl --cert ${name}.pem${key ? "" : ` --key ${name}.key`} https://${host.replace(/^\*/, "www")}/`;
  return (
    <KeyFile
      name={name}
      pair={issued}
      withoutKey={t("This file holds the certificate. The client uses it with its own private key.")}
      onClose={onClose}
    >
      <p>{t("To try it:")}</p>
      <p className="secret">
        <code>{command}</code>
        <CopyButton text={command} />
      </p>
    </KeyFile>
  );
}
