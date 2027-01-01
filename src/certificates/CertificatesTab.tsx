import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { Certificate, Workspace } from "../api/types";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { useToast } from "../ui/Toast";
import { AutomaticForm } from "./AutomaticForm";
import { AutomaticTable } from "./AutomaticTable";
import { CertificateDialog } from "./CertificateDialog";
import { CertificateTable } from "./CertificateTable";
import { ClientsForm } from "./ClientsForm";
import { IssuedCertificates } from "./IssuedCertificates";
import { ServerCertificates } from "./ServerCertificates";

interface CertificatesTabProps {
  workspace: Workspace;
  /** The settings of the workspace changed. */
  onSaved(): void;
}

/** The certificates of a workspace: for its domains, for its services, and those that its clients must show. */
export function CertificatesTab({ workspace, onSaved }: CertificatesTabProps) {
  const { t } = useI18n();
  const api = useApi();
  const { name, hosts } = workspace;
  const { data, error, reload } = useResource(`certificates of ${name}`, () => api.certificates(name));
  return (
    <>
      <p className="summary">
        {t(
          "The gateways serve the domains of this workspace in HTTPS with these certificates. They need SOAIG_HTTPS=on, or a default certificate.",
        )}
      </p>
      {error && <ErrorNotice error={error} />}
      {!data && !error && <Loading />}
      {data && !data.available && (
        <Notice tone="warning" title={t("The control plane has no key to protect the private ones.")}>
          {t("Run soaigctl certs again, with the same options: it creates encryption.key.")}
        </Notice>
      )}
      {!hosts?.length && (
        <Notice tone="neutral">
          {t("HTTPS needs a domain.")}{" "}
          <Link to={{ page: "workspace", workspace: name, tab: "domains" }}>
            {t("Give some to this workspace")}
          </Link>
        </Notice>
      )}
      {data && (
        <>
          <GivenCertificates
            workspace={workspace}
            certificates={data.items}
            isReady={data.available}
            onChanged={reload}
          />
          <section className="certificates">
            <h2>{t("Automatic certificates")}</h2>
            <AutomaticForm
              workspace={workspace}
              authority={data.authority}
              isReady={data.available && Boolean(hosts?.length)}
              onSaved={() => {
                onSaved();
                reload();
              }}
            />
            {workspace.automatic_certificates && (
              <AutomaticTable certificates={data.automatic} onRefresh={reload} />
            )}
          </section>
          <section className="certificates">
            <h2>{t("Certificates of the clients")}</h2>
            <ClientsForm key={workspace.client_authorities} workspace={workspace} onSaved={onSaved} />
          </section>
          <IssuedCertificates workspace={workspace} onSaved={onSaved} />
          <ServerCertificates workspace={name} />
        </>
      )}
    </>
  );
}

interface GivenCertificatesProps {
  workspace: Workspace;
  certificates: Certificate[];
  /** Whether the control plane accepts one. */
  isReady: boolean;
  onChanged(): void;
}

/** The ones that an administrator gave, and the ways to change them. */
function GivenCertificates({ workspace, certificates, isReady, onChanged }: GivenCertificatesProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { administrator } = useAccount();
  const [edited, setEdited] = useState<{ replaced?: Certificate }>();
  const [deleted, setDeleted] = useState<Certificate>();

  const remove = async (name: string) => {
    await api.deleteCertificate(workspace.name, name);
    setDeleted(undefined);
    onChanged();
    notify(t("{name} is deleted.", { name }));
  };
  return (
    <section className="certificates">
      <h2>{t("Your certificates")}</h2>
      {certificates.length > 0 ? (
        <CertificateTable
          certificates={certificates}
          onReplace={(replaced) => setEdited({ replaced })}
          onDelete={setDeleted}
        />
      ) : (
        <p className="hint">{t("None yet.")}</p>
      )}
      {administrator && isReady && (
        <button type="button" className="button" onClick={() => setEdited({})}>
          {t("Add a certificate")}
        </button>
      )}
      {edited && (
        <CertificateDialog
          workspace={workspace.name}
          replaced={edited.replaced}
          hasDomains={Boolean(workspace.hosts?.length)}
          onSaved={(name) => {
            setEdited(undefined);
            onChanged();
            notify(t("The certificate {name} is saved. The gateways use it within 10 seconds.", { name }));
          }}
          onClose={() => setEdited(undefined)}
        />
      )}
      {deleted && (
        <DeleteDialog
          name={deleted.name}
          consequence={
            deleted.purpose === "client"
              ? t("A certificate that a service still names cannot be deleted.")
              : t("The gateways use another certificate for its domains, or the default one.")
          }
          onDelete={() => remove(deleted.name)}
          onClose={() => setDeleted(undefined)}
        />
      )}
    </section>
  );
}
