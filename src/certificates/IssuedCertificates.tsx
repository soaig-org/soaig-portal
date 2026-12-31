import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { ClientAuthority, ClientCertificate, Workspace } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";
import { AuthorityActions } from "./AuthorityActions";
import { CreateAuthority } from "./CreateAuthority";
import { IssueDialog } from "./IssueDialog";
import { hasExpired, IssuedTable } from "./IssuedTable";

interface IssuedCertificatesProps {
  workspace: Workspace;
  /** The settings of the workspace changed. */
  onSaved(): void;
}

/** The certificates that Soaig signs for the clients of a workspace, with its own authority. */
export function IssuedCertificates({ workspace, onSaved }: IssuedCertificatesProps) {
  const { t } = useI18n();
  const api = useApi();
  const { administrator } = useAccount();
  const { name } = workspace;
  const { data, error, reload } = useResource(`clients of ${name}`, () => api.clientCertificates(name));
  return (
    <section className="certificates">
      <h2>{t("Certificates signed by Soaig")}</h2>
      <p className="hint">
        {t(
          "Soaig can sign the certificates of the clients of this workspace, so that you need no authority of your own. It keeps the key of its authority encrypted, and never the ones of the clients.",
        )}
      </p>
      {error && <ErrorNotice error={error} />}
      {!data && !error && <Loading />}
      {data && !data.authority && !administrator && <p className="hint">{t("None yet.")}</p>}
      {data && !data.authority && administrator && data.available && (
        <CreateAuthority
          help={t("Nothing changes for the clients until you ask for the certificates.")}
          onCreate={async () => {
            await api.createClientAuthority(name, false);
            reload();
          }}
        />
      )}
      {data?.authority && (
        <Issued
          workspace={workspace}
          authority={data.authority}
          certificates={data.items}
          onChanged={reload}
          onSaved={() => {
            onSaved();
            reload();
          }}
        />
      )}
    </section>
  );
}

interface IssuedProps extends IssuedCertificatesProps {
  authority: ClientAuthority;
  certificates: ClientCertificate[];
  onChanged(): void;
}

function Issued({ workspace, authority, certificates, onChanged, onSaved }: IssuedProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { administrator, mayEdit } = useAccount();
  const [isCreating, setCreating] = useState(false);
  const [removed, setRemoved] = useState<ClientCertificate>();
  const isRequired = workspace.client_authorities?.includes(authority.certificate) ?? false;
  const isEditor = mayEdit(workspace.name);

  const remove = async ({ name, serial }: ClientCertificate) => {
    await api.revokeClientCertificate(workspace.name, serial);
    setRemoved(undefined);
    onChanged();
    notify(t("The certificate of {name} is not accepted any more.", { name }));
  };
  return (
    <>
      {!isRequired && <RequireCertificates workspace={workspace} authority={authority} onSaved={onSaved} />}
      {certificates.length > 0 ? (
        <IssuedTable
          label={t("Certificates signed by Soaig")}
          ownerLabel={t("Client")}
          ownerOf={({ name }) => name}
          certificates={certificates}
          isEditor={isEditor}
          onRemove={setRemoved}
        />
      ) : (
        <p className="hint">{t("None yet.")}</p>
      )}
      {isEditor && (
        <button type="button" className="button" onClick={() => setCreating(true)}>
          {t("Create a certificate for a client")}
        </button>
      )}
      {administrator && (
        <ClientAuthorityActions
          workspace={workspace.name}
          authority={authority}
          isRequired={isRequired}
          onChanged={onSaved}
        />
      )}
      {isCreating && (
        <IssueDialog workspace={workspace} onCreated={onChanged} onClose={() => setCreating(false)} />
      )}
      {removed && (
        <DeleteDialog
          name={removed.name}
          {...(!hasExpired(removed) && {
            action: t("Revoke"),
            title: t("Revoke the certificate of {name}?", { name: removed.name }),
          })}
          consequence={
            hasExpired(removed)
              ? t("It has expired: the gateways refuse it already.")
              : t(
                  "The gateways refuse it within 10 seconds, for good. Update every gateway to 0.12.0 first: an older one would keep its former configuration.",
                )
          }
          onDelete={() => remove(removed)}
          onClose={() => setRemoved(undefined)}
        />
      )}
    </>
  );
}

interface RequireCertificatesProps extends IssuedCertificatesProps {
  authority: ClientAuthority;
}

/** Adds the authority to the ones of the workspace: from then on, the clients need a certificate. */
function RequireCertificates({ workspace, authority, onSaved }: RequireCertificatesProps) {
  const { t } = useI18n();
  const api = useApi();
  const { administrator } = useAccount();
  const { name, client_authorities: others } = workspace;
  const { onSubmit, error, busy } = useSubmit(async () => {
    await api.updateWorkspace(name, { client_authorities: `${others ?? ""}${authority.certificate}` });
    onSaved();
  });
  return (
    <Notice tone="warning" title={t("The gateways do not ask for these certificates yet.")}>
      <p>
        {others
          ? t("They will accept them next to the ones of your authorities.")
          : t(
              "They will refuse the clients without one, and the calls without HTTPS. Give a certificate to each client first.",
            )}
      </p>
      {error && <ErrorNotice error={error} />}
      {administrator && (
        <form onSubmit={onSubmit}>
          <button type="submit" className="button" aria-disabled={busy}>
            {others ? t("Accept these certificates") : t("Ask for a certificate")}
          </button>
        </form>
      )}
    </Notice>
  );
}

interface ClientAuthorityActionsProps {
  workspace: string;
  authority: ClientAuthority;
  /** Whether the clients of the workspace need one of its certificates. */
  isRequired: boolean;
  onChanged(): void;
}

function ClientAuthorityActions({
  workspace,
  authority,
  isRequired,
  onChanged,
}: ClientAuthorityActionsProps) {
  const { t } = useI18n();
  const api = useApi();
  const replace = {
    label: t("Replace the authority"),
    title: t("Replace the authority?"),
    confirm: t("Replace"),
    consequence: t(
      "The gateways refuse every certificate that it signed. Each client needs a new one. Do this if someone may have the key of the authority.",
    ),
    run: () => api.createClientAuthority(workspace, true),
  };
  const remove = {
    label: t("Delete the authority"),
    title: t("Delete the authority?"),
    consequence: t("The list of its certificates goes with it, the revoked ones included."),
    run: () => api.deleteClientAuthority(workspace),
  };
  return (
    <AuthorityActions
      name={workspace}
      notAfter={authority.not_after}
      actions={isRequired ? [replace] : [replace, remove]}
      onChanged={onChanged}
    />
  );
}
