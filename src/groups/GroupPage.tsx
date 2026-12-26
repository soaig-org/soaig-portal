import { useState } from "react";
import { useApi } from "../api/session";
import type { Group, Rights } from "../api/types";
import { useResource } from "../api/useResource";
import { navigate } from "../app/router";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { TextField } from "../ui/TextField";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";
import { RightsFields } from "../users/RightsFields";

const backToList = () => navigate({ page: "users" }, { replace: true });

/** Gives rights to a group. Without a name, to one that has none yet. */
export function GroupPage({ name }: { name?: string }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { data: groups, error } = useResource("groups", () => api.groups());
  const [isDeleting, setIsDeleting] = useState(false);
  const group = groups?.find((candidate) => candidate.name === name);
  const isUnknown = groups && name && !group;

  const remove = async () => {
    await api.deleteGroup(name as string);
    notify(t("{name} is deleted.", { name: name as string }));
    backToList();
  };

  return (
    <>
      <PageHeader title={name ?? t("New group")} parent={{ label: t("Users"), to: { page: "users" } }}>
        {group && (
          <button type="button" className="button danger" onClick={() => setIsDeleting(true)}>
            {t("Delete")}
          </button>
        )}
      </PageHeader>
      <p className="summary">
        {t("Rights are read at the sign in: a change closes the sessions of everyone who uses the provider.")}
      </p>
      {error && <ErrorNotice error={error} />}
      {!groups && !error && <Loading />}
      {isUnknown && <p>{t("This group has no rights.")}</p>}
      {groups && !isUnknown && <GroupForm group={group} groups={groups} />}
      {isDeleting && name && (
        <DeleteDialog
          name={name}
          consequence={t("Its members lose the rights that it gives.")}
          onDelete={remove}
          onClose={() => setIsDeleting(false)}
        />
      )}
    </>
  );
}

function GroupForm({ group, groups }: { group?: Group; groups: Group[] }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const [name, setName] = useState("");
  const [rights, setRights] = useState<Rights>(group ?? { administrator: false, roles: {} });

  const { onSubmit, onChange, error, busy } = useSubmit(async () => {
    const saved = group?.name ?? name;
    // Saving replaces: a new group must not take the place of another one.
    if (!group && groups.some((other) => other.name === saved))
      throw new Error("This group already has rights.");
    await api.saveGroup(saved, rights);
    notify(t("{name} is saved.", { name: saved }));
    backToList();
  });

  return (
    <form className="small-form" onSubmit={onSubmit} onChange={onChange}>
      {error && <ErrorNotice error={error} />}
      {!group && (
        <TextField
          label={t("Name")}
          help={t("Exactly as the provider sends it, slashes included.")}
          autoComplete="off"
          required
          maxLength={256}
          value={name}
          onChange={setName}
        />
      )}
      <RightsFields rights={rights} onChange={setRights} />
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Save")}
      </button>
    </form>
  );
}
