import { type FormEvent, type ReactNode, useId } from "react";
import { useAccount } from "../account/AccountProvider";
import { AUDITED_KINDS, type AuditFilter } from "../api/types";
import { navigate } from "../app/router";
import { useI18n } from "../i18n";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";

/** The filter is in the address: a link shows the same changes to someone else. */
export function AuditFilters({ filter }: { filter: AuditFilter }) {
  const { t } = useI18n();
  const { readsEveryWorkspace } = useAccount();
  const { workspaces = [] } = useWorkspaces();
  // The one of the filter comes first, so that it stays selected while the others load.
  const names = new Set([filter.workspace, ...workspaces.map(({ name }) => name)].filter(Boolean));

  const apply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const filled = [...new FormData(event.currentTarget)].filter(([, value]) => value !== "");
    navigate({ page: "audit", filter: Object.fromEntries(filled) });
  };

  return (
    <form className="filters" onSubmit={apply}>
      <Select name="workspace" label={t("Workspace")} value={filter.workspace}>
        {readsEveryWorkspace && <option value="">{t("All of them")}</option>}
        {[...names].map((name) => (
          <option key={name}>{name}</option>
        ))}
      </Select>
      <Select name="kind" label={t("Kind")} value={filter.kind}>
        <option value="">{t("All of them")}</option>
        {AUDITED_KINDS.map((kind) => (
          <option key={kind}>{kind}</option>
        ))}
      </Select>
      <Input name="name" label={t("Name")} value={filter.name} />
      <Input name="author" label={t("Author")} value={filter.author} />
      <button type="submit" className="button">
        {t("Apply the filter")}
      </button>
    </form>
  );
}

interface FilterProps {
  name: keyof AuditFilter;
  label: string;
  value?: string;
}

function Select({ name, label, value, children }: FilterProps & { children: ReactNode }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} name={name} defaultValue={value}>
        {children}
      </select>
    </div>
  );
}

function Input({ name, label, value }: FilterProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={name} autoComplete="off" spellCheck={false} defaultValue={value} />
    </div>
  );
}
