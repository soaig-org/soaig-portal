import { useState } from "react";
import { useApi } from "../api/session";
import type { NewClientCertificate, Workspace } from "../api/types";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { CopyButton } from "../ui/CopyButton";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { saveFile } from "../ui/saveFile";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { PemField } from "./PemField";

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
        <IssueForm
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

interface IssueFormProps {
  workspace: string;
  onIssued(certificate: NewClientCertificate): void;
  onClose(): void;
}

function IssueForm({ workspace, onIssued, onClose }: IssueFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const [name, setName] = useState("");
  const [days, setDays] = useState("90");
  const [keyFrom, setKeyFrom] = useState<"soaig" | "client">("soaig");
  const [request, setRequest] = useState("");
  const { onSubmit, error, busy } = useSubmit(async () => {
    const document = { name, days: Number(days), ...(keyFrom === "client" && { request }) };
    onIssued(await api.createClientCertificate(workspace, document));
  });
  return (
    <form className="small-form" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <TextField
        label={t("Name")}
        help={t("Who will use it. To renew a certificate, create another one with the same name.")}
        required
        autoComplete="off"
        value={name}
        onChange={setName}
      />
      <TextField
        label={t("Valid for, in days")}
        help={t("One year at most. A problem opens 14 days before the end.")}
        type="number"
        min={1}
        max={365}
        required
        value={days}
        onChange={setDays}
      />
      <Alternatives<"soaig" | "client">
        legend={t("Private key")}
        value={keyFrom}
        onChange={setKeyFrom}
        options={[
          {
            value: "soaig",
            label: t("Created here"),
            help: t("You see it once, and give it to the client by a safe way."),
          },
          {
            value: "client",
            label: t("Created by the client"),
            help: t("Safer: the client keeps its key, and sends you a certificate request (CSR)."),
          },
        ]}
      />
      {keyFrom === "soaig" && window.isSecureContext === false && (
        <Notice tone="warning" title={t("This page is not in HTTPS.")}>
          {t("The control plane refuses a private key that crosses the network in clear.")}
        </Notice>
      )}
      {keyFrom === "client" && (
        <PemField
          label={t("Certificate request")}
          fileLabel={t("Request file")}
          help={t("In PEM. Only its public key counts: the name is the one above.")}
          value={request}
          onChange={setRequest}
        />
      )}
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t("Cancel")}
        </button>
        <button type="submit" className="button primary" aria-disabled={busy}>
          {t("Create")}
        </button>
      </div>
    </form>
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
  const { name, certificate, private_key: key } = issued;
  const file = `${name}.pem`;
  const content = `${certificate}${key ?? ""}`;
  const command = `curl --cert ${file}${key ? "" : ` --key ${name}.key`} https://${host.replace(/^\*/, "www")}/`;
  return (
    <>
      <p>
        {key
          ? t(
              "This file holds the certificate and its private key. Soaig does not keep the key: nobody will be able to read it again.",
            )
          : t("This file holds the certificate. The client uses it with its own private key.")}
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
      <p>{t("To try it:")}</p>
      <p className="secret">
        <code>{command}</code>
        <CopyButton text={command} />
      </p>
      <div className="actions">
        <button type="button" className="button primary" onClick={onClose}>
          {t("I have saved it")}
        </button>
      </div>
    </>
  );
}
