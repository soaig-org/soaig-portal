import { useState } from "react";
import { useApi } from "../api/session";
import type { NewServerRenewal, StoredObject } from "../api/types";
import { useI18n } from "../i18n";
import { CodeSamples } from "../ui/CodeSamples";
import { CopyButton } from "../ui/CopyButton";
import { Dialog } from "../ui/Dialog";
import { ErrorNotice } from "../ui/Feedback";
import { useSubmit } from "../ui/useSubmit";
import { ClearTextNotice } from "./ClearTextNotice";
import { ServiceField } from "./ServiceField";
import { directoryOf, isOnHttps, renewalSamples } from "./serverSamples";

interface RenewalDialogProps {
  workspace: string;
  /** Those without a renewal. */
  services: StoredObject[];
  onCreated(): void;
  onClose(): void;
}

/** Lets a server ask for its certificates, then shows what it needs for that, once. */
export function RenewalDialog({ workspace, services, onCreated, onClose }: RenewalDialogProps) {
  const { t } = useI18n();
  // The list above loses the service as soon as it has a renewal.
  const [candidates] = useState(services);
  const [created, setCreated] = useState<{ renewal: NewServerRenewal; host: string }>();
  return (
    <Dialog title={t("Renew automatically")} onClose={onClose} closesOutside={false}>
      {created ? (
        <NewRenewal {...created} onClose={onClose} />
      ) : (
        <RenewalForm
          workspace={workspace}
          services={candidates}
          onCreated={(renewal, host) => {
            setCreated({ renewal, host });
            onCreated();
          }}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}

interface RenewalFormProps extends Omit<RenewalDialogProps, "onCreated"> {
  onCreated(renewal: NewServerRenewal, host: string): void;
}

function RenewalForm({ workspace, services, onCreated, onClose }: RenewalFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const [service, setService] = useState(services[0]?.name ?? "");
  const { onSubmit, error, busy } = useSubmit(async () => {
    const host = String(services.find(({ name }) => name === service)?.host);
    onCreated(await api.createServerRenewal(workspace, service), host);
  });
  return (
    <form className="small-form" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      <p>
        {t(
          "The server asks the control plane for its certificate, then for the next ones, with the protocol ACME. Its private key never leaves it.",
        )}
      </p>
      <ServiceField services={services} value={service} onChange={setService} />
      <ClearTextNotice />
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t("Cancel")}
        </button>
        <button type="submit" className="button primary" aria-disabled={busy}>
          {t("Create the access")}
        </button>
      </div>
    </form>
  );
}

interface NewRenewalProps {
  renewal: NewServerRenewal;
  host: string;
  onClose(): void;
}

function NewRenewal({ renewal, host, onClose }: NewRenewalProps) {
  const { t } = useI18n();
  const facts = [
    [t("ACME directory"), directoryOf(renewal)],
    [t("Key identifier (EAB)"), renewal.key_id],
    [t("Secret (EAB)"), renewal.secret],
  ] as const;
  return (
    <>
      <p>{t("Give these to the ACME client of the server. The secret is not shown again.")}</p>
      <dl className="renewal-access">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="secret">
              <code>{value}</code>
              <CopyButton text={value} />
            </dd>
          </div>
        ))}
      </dl>
      <CodeSamples samples={renewalSamples(renewal, host)} />
      <p className="hint">
        {!isOnHttps() &&
          `${t("Write the HTTPS address of the control plane, with its port, in place of CONTROL_PLANE.")} `}
        {t(
          "The server must reach the control plane in HTTPS, at this address or at another of its names. ca.crt is who signs the certificate of the control plane: leave it out for a public authority.",
        )}
      </p>
      <div className="actions">
        <button type="button" className="button primary" onClick={onClose}>
          {t("I have copied it")}
        </button>
      </div>
    </>
  );
}
