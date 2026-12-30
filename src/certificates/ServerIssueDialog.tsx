import { useState } from "react";
import { useApi } from "../api/session";
import type { NewServerCertificate, StoredObject } from "../api/types";
import { useI18n } from "../i18n";
import { CodeSamples } from "../ui/CodeSamples";
import { Dialog } from "../ui/Dialog";
import { IssueForm } from "./IssueForm";
import { KeyFile } from "./KeyFile";
import { ServiceField } from "./ServiceField";
import { certificateSamples } from "./serverSamples";

interface ServerIssueDialogProps {
  workspace: string;
  services: StoredObject[];
  onCreated(): void;
  onClose(): void;
}

/** Creates the certificate of the server of a service, then shows it with its private key, once. */
export function ServerIssueDialog({ workspace, services, onCreated, onClose }: ServerIssueDialogProps) {
  const { t } = useI18n();
  const api = useApi();
  const [service, setService] = useState(services[0]?.name ?? "");
  const [issued, setIssued] = useState<NewServerCertificate>();
  return (
    // A click beside it would lose the private key.
    <Dialog title={t("Create a certificate for a server")} onClose={onClose} closesOutside={false}>
      {issued ? (
        <KeyFile
          name={issued.service}
          pair={issued}
          withoutKey={t("This file holds the certificate. The server uses it with its own private key.")}
          onClose={onClose}
        >
          <p>{t("Put it on the server, readable by it alone, then:")}</p>
          <CodeSamples samples={certificateSamples(issued)} />
        </KeyFile>
      ) : (
        <IssueForm
          days={365}
          hereHelp={t("You see it once, and put it on the server by a safe way.")}
          elsewhere={{
            label: t("Created on the server"),
            help: t("Safer: the key stays on the server, and you give its certificate request (CSR)."),
          }}
          onCreate={async (life) => {
            setIssued(await api.createServerCertificate(workspace, { service, ...life }));
            onCreated();
          }}
          onClose={onClose}
        >
          <ServiceField services={services} value={service} onChange={setService} />
        </IssueForm>
      )}
    </Dialog>
  );
}
