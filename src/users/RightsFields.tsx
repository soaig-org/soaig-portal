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
  const general = t(ROLE_LABELS[roles[EVERY_WORKSPACE] ?? "none"]);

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
              "A viewer reads, an editor also changes. Each workspace inherits the role in every workspace, the next ones too. A role chosen in one workspace replaces it there.",
            )}
          </p>
          <RoleSelect
            label={t("Every workspace")}
            otherwise={t("No access")}
            choices={["viewer", "editor"]}
            role={roles[EVERY_WORKSPACE]}
            onChange={(role) => setRole(EVERY_WORKSPACE, role)}
          />
          {workspaces.map(({ name }) => (
            <RoleSelect
              key={name}
              label={name}
              otherwise={t("Inherited: {role}", { role: general })}
              choices={["viewer", "editor", "none"]}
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
  otherwise: string;
  choices: Role[];
  role?: Role;
  onChange(role?: Role): void;
}

function RoleSelect({ label, otherwise, choices, role, onChange }: RoleSelectProps) {
  const { t } = useI18n();
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={role ?? ""} onChange={(e) => onChange((e.target.value || undefined) as Role)}>
        <option value="">{otherwise}</option>
        {choices.map((choice) => (
          <option key={choice} value={choice}>
            {t(ROLE_LABELS[choice])}
          </option>
        ))}
      </select>
    </div>
  );
}
