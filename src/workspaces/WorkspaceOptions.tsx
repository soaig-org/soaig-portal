import { useI18n } from "../i18n";
import { useWorkspaces } from "./WorkspacesProvider";
import { typeLabel, WORKSPACE_TYPES } from "./WorkspaceType";

/** The options of a list of workspaces, production apart from the rest once a workspace has a type. */
export function WorkspaceOptions({ names }: { names: string[] }) {
  const { t } = useI18n();
  const { workspaces = [] } = useWorkspaces();
  const types = new Map(workspaces.map(({ name, type }) => [name, type]));
  const options = (names: string[]) => names.map((name) => <option key={name}>{name}</option>);

  if (!names.some((name) => types.get(name))) return options(names);
  return [...WORKSPACE_TYPES, null].map((type) => {
    const members = names.filter((name) => (types.get(name) ?? null) === type);
    if (members.length === 0) return null;
    return (
      <optgroup key={type} label={type ? typeLabel(t, type) : t("Without a type")}>
        {options(members)}
      </optgroup>
    );
  });
}
