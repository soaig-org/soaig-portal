import { useId } from "react";
import { EVERY_WORKSPACE, type Rights, type Role } from "../api/types";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { ROLE_LABELS } from "./RightsSummary";

interface RightsFieldsProps {
  rights: Rights;
  onChange(rights: Rights): void;
}

/** Chooses the role on the platform, then one in each workspace. */
export function RightsFields({ rights, onChange }: RightsFieldsProps) {
  const { t } = useI18n();
  const { workspaces = [] } = useWorkspaces();
  const { administrator, roles } = rights;
  const general = roles[EVERY_WORKSPACE];

  const setRole = (workspace: string, role?: Role) => {
    const { [workspace]: _, ...others } = roles;
    onChange({ administrator, roles: role ? { ...others, [workspace]: role } : others });
  };

  return (
    <>
      <Alternatives<"member" | "administrator">
        legend={t("On the platform")}
        value={administrator ? "administrator" : "member"}
        onChange={(value) => onChange({ administrator: value === "administrator", roles })}
        options={[
          { value: "member", label: t("Member"), help: t("Has a role in each workspace, chosen below.") },
          {
            value: "administrator",
            label: t("Administrator"),
            help: t("Does everything, in every workspace, and manages the users."),
          },
        ]}
      />
      {!administrator && (
        <fieldset className="roles">
          <legend>{t("In the workspaces")}</legend>
          <p className="hint">
            {t(
              "A viewer reads, an editor also changes. The role in every workspace is the general one, for the next workspaces too. A role chosen in one workspace replaces it there.",
            )}
          </p>
          <RoleSelect
            label={t("Every workspace")}
            none={t("No access")}
            role={general}
            onChange={(role) => setRole(EVERY_WORKSPACE, role)}
          />
          {workspaces.map(({ name }) => (
            <RoleSelect
              key={name}
              label={name}
              none={general ? t("General role: {role}", { role: t(ROLE_LABELS[general]) }) : t("No access")}
              role={roles[name]}
              onChange={(role) => setRole(name, role)}
            />
          ))}
        </fieldset>
      )}
    </>
  );
}

interface RoleSelectProps {
  label: string;
  /** What applies when no role is chosen here. */
  none: string;
  role?: Role;
  onChange(role?: Role): void;
}

function RoleSelect({ label, none, role, onChange }: RoleSelectProps) {
  const { t } = useI18n();
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={role ?? ""} onChange={(e) => onChange((e.target.value || undefined) as Role)}>
        <option value="">{none}</option>
        {Object.entries(ROLE_LABELS).map(([value, title]) => (
          <option key={value} value={value}>
            {t(title)}
          </option>
        ))}
      </select>
    </div>
  );
}
