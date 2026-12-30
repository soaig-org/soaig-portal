import { useI18n } from "../i18n";
import { WorkspaceOptions } from "./WorkspaceOptions";
import { useWorkspaces } from "./WorkspacesProvider";

interface WorkspaceFilterProps {
  /** Nothing for every workspace. */
  value?: string;
  /** The ones of the caller by default. */
  names?: string[];
  /** Receives an empty name for every workspace. */
  onChange(workspace: string): void;
}

/** Limits a page that shows every workspace to one of them. */
export function WorkspaceFilter({ value, names, onChange }: WorkspaceFilterProps) {
  const { t } = useI18n();
  const { workspaces = [] } = useWorkspaces();
  return (
    <select aria-label={t("Workspace")} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
      <option value="">{t("Every workspace")}</option>
      <WorkspaceOptions names={names ?? workspaces.map(({ name }) => name)} />
    </select>
  );
}
