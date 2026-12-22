import { useId } from "react";
import { EVERY_WORKSPACE, type Rights, type Role } from "../api/types";
import { useI18n } from "../i18n";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { ROLE_LABELS } from "./RightsSummary";

interface RightsFieldsProps {
  rights: Rights;
  onChange(rights: Rights): void;
}

/** Chooses between an administrator, and a role in each workspace. */
export function RightsFields({ rights, onChange }: RightsFieldsProps) {
  const { t } = useI18n();
  const { workspaces = [] } = useWorkspaces();
  const { administrator, roles } = rights;

  const setRole = (workspace: string, role?: Role) => {
    const { [workspace]: _, ...others } = roles;
    onChange({ administrator, roles: role ? { ...others, [workspace]: role } : others });
  };

  return (
    <>
      <div className="field">
        <label className="check">
          <input
            type="checkbox"
            checked={administrator}
            onChange={(e) => onChange({ administrator: e.target.checked, roles })}
          />
          {t("Administrator")}
        </label>
        <p className="hint">{t("Does everything, in every workspace, and manages the users.")}</p>
      </div>
      {!administrator && (
        <fieldset className="roles">
          <legend>{t("Roles")}</legend>
          <p className="hint">
            {t("A viewer reads, an editor also changes. The role in a workspace replaces the general one.")}
          </p>
          {[EVERY_WORKSPACE, ...workspaces.map(({ name }) => name)].map((workspace) => (
            <RoleSelect
              key={workspace}
              label={workspace === EVERY_WORKSPACE ? t("Every workspace") : workspace}
              role={roles[workspace]}
              onChange={(role) => setRole(workspace, role)}
            />
          ))}
        </fieldset>
      )}
    </>
  );
}

interface RoleSelectProps {
  label: string;
  role?: Role;
  onChange(role?: Role): void;
}

function RoleSelect({ label, role, onChange }: RoleSelectProps) {
  const { t } = useI18n();
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={role ?? ""} onChange={(e) => onChange((e.target.value || undefined) as Role)}>
        <option value="">–</option>
        {Object.entries(ROLE_LABELS).map(([value, title]) => (
          <option key={value} value={value}>
            {t(title)}
          </option>
        ))}
      </select>
    </div>
  );
}
