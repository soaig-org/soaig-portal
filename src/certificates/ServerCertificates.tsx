import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type {
  ServerAuthority,
  ServerCertificate,
  ServerRenewal,
  ServerCertificates as Servers,
  StoredObject,
} from "../api/types";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { useToast } from "../ui/Toast";
import { AuthorityActions } from "./AuthorityActions";
import { CreateAuthority } from "./CreateAuthority";
import { hasExpired, IssuedTable } from "./IssuedTable";
import { RenewalDialog } from "./RenewalDialog";
import { RenewalTable } from "./RenewalTable";
import { ServerIssueDialog } from "./ServerIssueDialog";

/** The certificates that Soaig signs for the servers behind the services of a workspace. */
export function ServerCertificates({ workspace }: { workspace: string }) {
  const { t } = useI18n();
  const api = useApi();
  const { administrator } = useAccount();
  const { data, error, reload } = useResource(`servers of ${workspace}`, async () => {
    const [servers, services] = await Promise.all([
      api.serverCertificates(workspace),
      api.list(workspace, "services"),
    ]);
    return { servers, services };
  });
  const { authority, available } = data?.servers ?? {};
  return (
    <section className="certificates">
      <h2>{t("Certificates of the servers")}</h2>
      <p className="hint">
        {t(
          "The gateways can call your servers in HTTPS without a public certificate: Soaig signs the ones of the services of this workspace, and each server can renew its own alone.",
        )}
      </p>
      {error && <ErrorNotice error={error} />}
      {!data && !error && <Loading />}
      {data && !authority && !administrator && <p className="hint">{t("None yet.")}</p>}
      {!authority && administrator && available && (
        <CreateAuthority
          label={t("Create the authority of the servers")}
          help={t("Nothing changes for the services until they accept its certificates.")}
          onCreate={async () => {
            await api.createServerAuthority(workspace, false);
            reload();
          }}
        />
      )}
      {data && authority && (
        <Signed
          workspace={workspace}
          authority={authority}
          servers={data.servers}
          services={data.services}
          onChanged={reload}
        />
      )}
    </section>
  );
}

interface SignedProps {
  workspace: string;
  authority: ServerAuthority;
  servers: Servers;
  services: StoredObject[];
  onChanged(): void;
}

function Signed({ workspace, authority, servers, services, onChanged }: SignedProps) {
  const { t } = useI18n();
  const { administrator, mayEdit } = useAccount();
  const [opened, setOpened] = useState<"renewal" | "certificate">();
  const [removed, setRemoved] = useState<ServerCertificate>();
  const [stopped, setStopped] = useState<ServerRenewal>();
  const isEditor = mayEdit(workspace);
  const { items, renewals } = servers;
  const renewable = services.filter(({ name }) => !renewals.some(({ service }) => service === name));
  const dialog = { workspace, onCreated: onChanged, onClose: () => setOpened(undefined) };
  return (
    <>
      <NotAccepted workspace={workspace} services={services} servers={servers} />
      {renewals.length > 0 && <RenewalTable renewals={renewals} isEditor={isEditor} onStop={setStopped} />}
      {items.length > 0 ? (
        <IssuedTable
          label={t("Certificates of the servers")}
          ownerLabel={t("Service")}
          ownerOf={({ service }) => service}
          about={({ host, former }) => (
            <>
              <code>{host}</code> {former && <Badge tone="warning">{t("Former authority")}</Badge>}
            </>
          )}
          certificates={items}
          isEditor={isEditor}
          onRemove={setRemoved}
        />
      ) : (
        <p className="hint">{t("None yet.")}</p>
      )}
      {isEditor && services.length === 0 && (
        <p className="hint">
          <Link to={{ page: "new", workspace, kind: "services" }}>{t("Create a service first")}</Link>
        </p>
      )}
      {isEditor && services.length > 0 && (
        <div className="actions">
          {renewable.length > 0 && (
            <button type="button" className="button" onClick={() => setOpened("renewal")}>
              {t("Renew automatically")}
            </button>
          )}
          <button type="button" className="button" onClick={() => setOpened("certificate")}>
            {t("Create a certificate for a server")}
          </button>
        </div>
      )}
      {administrator && (
        <ServerAuthorityActions
          workspace={workspace}
          authority={authority}
          servers={servers}
          onChanged={onChanged}
        />
      )}
      {opened === "renewal" && <RenewalDialog {...dialog} services={renewable} />}
      {opened === "certificate" && <ServerIssueDialog {...dialog} services={services} />}
      {removed && (
        <RemoveCertificate
          workspace={workspace}
          certificate={removed}
          onRemoved={onChanged}
          onClose={() => setRemoved(undefined)}
        />
      )}
      {stopped && (
        <StopRenewal
          workspace={workspace}
          service={stopped.service}
          onRemoved={onChanged}
          onClose={() => setStopped(undefined)}
        />
      )}
    </>
  );
}

type NotAcceptedProps = Pick<SignedProps, "workspace" | "services" | "servers">;

/** The services that have a certificate, and still call their server without it. */
function NotAccepted({ workspace, services, servers: { items, renewals } }: NotAcceptedProps) {
  const { t } = useI18n();
  const served = new Set([...items, ...renewals].map(({ service }) => service));
  const waiting = services.filter((service) => served.has(service.name) && !service.workspace_authority);
  if (waiting.length === 0) return null;
  return (
    <Notice tone="warning" title={t("These services do not accept the certificates of this authority yet.")}>
      <p>
        {t(
          "Once the server has its certificate, choose the protocol https in the service, and turn on “Workspace authority”.",
        )}
      </p>
      <ul>
        {waiting.map(({ name }) => (
          <li key={name}>
            <Link to={{ page: "edit", workspace, kind: "services", name }}>{name}</Link>
          </li>
        ))}
      </ul>
    </Notice>
  );
}

type ServerAuthorityActionsProps = Omit<SignedProps, "services">;

function ServerAuthorityActions(props: ServerAuthorityActionsProps) {
  const { workspace, authority, servers, onChanged } = props;
  const { t } = useI18n();
  const api = useApi();
  const replace = {
    label: t("Replace the authority of the servers"),
    title: t("Replace the authority?"),
    confirm: t("Replace"),
    consequence: t(
      "The gateways accept both authorities until you refuse the former one. Meanwhile, give a new certificate to each server.",
    ),
    run: () => api.createServerAuthority(workspace, true),
  };
  const refuse = {
    label: t("Refuse the former authority"),
    title: t("Refuse the former authority?"),
    confirm: t("Refuse"),
    consequence: t(
      "The gateways do not call a server any more if its certificate still comes from the former authority.",
    ),
    run: () => api.removeFormerServerAuthority(workspace),
  };
  const remove = {
    label: t("Delete the authority of the servers"),
    title: t("Delete the authority?"),
    consequence: t("The list of its certificates goes with it, the revoked ones included."),
    run: () => api.deleteServerAuthority(workspace),
  };
  return (
    <AuthorityActions
      name={workspace}
      notAfter={authority.not_after}
      actions={[servers.former ? refuse : replace, ...(servers.used ? [] : [remove])]}
      onChanged={onChanged}
    />
  );
}

interface RemovalProps {
  workspace: string;
  onRemoved(): void;
  onClose(): void;
}

function RemoveCertificate(props: RemovalProps & { certificate: ServerCertificate }) {
  const { workspace, certificate, onRemoved, onClose } = props;
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { service: name, serial } = certificate;
  const isOver = hasExpired(certificate);
  return (
    <DeleteDialog
      name={name}
      {...(!isOver && { action: t("Revoke"), title: t("Revoke the certificate of {name}?", { name }) })}
      consequence={
        isOver
          ? t("It has expired: the gateways refuse it already.")
          : t(
              "The gateways refuse it within 10 seconds, for good: the service fails until its server has another one. Update every gateway to 0.13.0 first.",
            )
      }
      onDelete={async () => {
        await api.revokeServerCertificate(workspace, serial);
        onClose();
        onRemoved();
        notify(t("The certificate of {name} is not accepted any more.", { name }));
      }}
      onClose={onClose}
    />
  );
}

function StopRenewal({ workspace, service, onRemoved, onClose }: RemovalProps & { service: string }) {
  const { t } = useI18n();
  const api = useApi();
  return (
    <DeleteDialog
      name={service}
      title={t("Stop the renewal of {name}?", { name: service })}
      action={t("Stop")}
      consequence={t(
        "The server cannot ask for a certificate any more. The one that it has stays good until it expires, or until you revoke it.",
      )}
      onDelete={async () => {
        await api.deleteServerRenewal(workspace, service);
        onClose();
        onRemoved();
      }}
      onClose={onClose}
    />
  );
}
