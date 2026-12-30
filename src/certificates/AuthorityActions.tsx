import { useState } from "react";
import { useApi } from "../api/session";
import type { ClientAuthority } from "../api/types";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { Expiry } from "./Expiry";

interface AuthorityActionsProps {
  workspace: string;
  authority: ClientAuthority;
  /** Whether the clients of the workspace need one of its certificates. */
  isRequired: boolean;
  onChanged(): void;
}

/** What an administrator may do with the authority itself. */
export function AuthorityActions({ workspace, authority, isRequired, onChanged }: AuthorityActionsProps) {
  const { t } = useI18n();
  const api = useApi();
  const [wanted, setWanted] = useState<"replace" | "delete">();
  const close = () => setWanted(undefined);
  const run = async (action: () => Promise<unknown>) => {
    await action();
    close();
    onChanged();
  };
  return (
    <>
      <p className="hint">
        {t("The authority of this workspace expires on")} <Expiry notAfter={authority.not_after} />
      </p>
      <div className="actions">
        <button type="button" className="button small" onClick={() => setWanted("replace")}>
          {t("Replace the authority")}
        </button>
        {!isRequired && (
          <button type="button" className="button small" onClick={() => setWanted("delete")}>
            {t("Delete the authority")}
          </button>
        )}
      </div>
      {wanted === "replace" && (
        <DeleteDialog
          name={workspace}
          title={t("Replace the authority?")}
          action={t("Replace")}
          consequence={t(
            "The gateways refuse every certificate that it signed. Each client needs a new one. Do this if someone may have the key of the authority.",
          )}
          onDelete={() => run(() => api.createClientAuthority(workspace, true))}
          onClose={close}
        />
      )}
      {wanted === "delete" && (
        <DeleteDialog
          name={workspace}
          title={t("Delete the authority?")}
          consequence={t("The list of its certificates goes with it, the revoked ones included.")}
          onDelete={() => run(() => api.deleteClientAuthority(workspace))}
          onClose={close}
        />
      )}
    </>
  );
}
