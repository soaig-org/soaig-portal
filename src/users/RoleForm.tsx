import { useState } from "react";
import { useApi } from "../api/session";
import type { Rights, User } from "../api/types";
import { useI18n } from "../i18n";
import { ErrorNotice, Notice } from "../ui/Feedback";
import { useSubmit } from "../ui/useSubmit";
import { RightsFields } from "./RightsFields";

interface RoleFormProps {
  user: User;
  /** Without one, only SOAIG_ADMIN_TOKEN could manage the users. */
  isOnlyAdministrator: boolean;
  onSaved(): void;
}

/** The role of a user on the platform and in each workspace. */
export function RoleForm({ user, isOnlyAdministrator, onSaved }: RoleFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const [rights, setRights] = useState<Rights>({ administrator: user.administrator, roles: user.roles });
  const { onSubmit, onChange, error, busy } = useSubmit(async () => {
    await api.updateUser(user.name, rights);
    onSaved();
  });
  const isLocked = user.external || isOnlyAdministrator;

  return (
    <form className="small-form" onSubmit={onSubmit} onChange={onChange}>
      {error && <ErrorNotice error={error} />}
      {user.external && (
        <Notice tone="neutral">
          {t(
            "These rights are those of their groups in the identity provider, read again at each sign in, and the workspace that they created. To change them, change the rights of a group, in the page of the users.",
          )}
        </Notice>
      )}
      {!user.external && isOnlyAdministrator && (
        <Notice tone="neutral">
          {t(
            "This is the only administrator. Choose another one before you remove this right or this account.",
          )}
        </Notice>
      )}
      <fieldset className="fields" disabled={isLocked}>
        <RightsFields rights={rights} onChange={setRights} />
      </fieldset>
      {!isLocked && (
        <button type="submit" className="button primary" aria-disabled={busy}>
          {t("Save")}
        </button>
      )}
    </form>
  );
}
