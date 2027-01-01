import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { Profile, User } from "../api/types";
import { useResource } from "../api/useResource";
import { Link, navigate, type Tab } from "../app/router";
import { useI18n } from "../i18n";
import { LostAuthenticator } from "../secondFactor/LostAuthenticator";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { NewPasswordField } from "../ui/NewPasswordField";
import { PageHeader } from "../ui/PageHeader";
import { Tabs } from "../ui/Tabs";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";
import { ProfileFields } from "./ProfileFields";
import { identity } from "./profile";
import { RoleForm } from "./RoleForm";

/** Who a user is, and what they may do: a tab for each. */
export function UserPage({ name, tab }: Tab & { name: string }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const account = useAccount();
  const { data, error, reload } = useResource(name, async () => {
    const [user, users] = await Promise.all([api.user(name), api.users()]);
    const others = users.filter((other) => other.name !== name);
    return { user, isOnlyAdministrator: user.administrator && !others.some((other) => other.administrator) };
  });
  const user = data?.user;
  const isRoleTab = tab === "role";
  const [isDeleting, setIsDeleting] = useState(false);

  const remove = async () => {
    await api.deleteUser(name);
    notify(t("{name} is deleted.", { name }));
    navigate({ page: "users" }, { replace: true });
  };

  const onSaved = () => {
    notify(t("{name} is saved.", { name }));
    reload();
    if (name === account.name) account.reload();
  };

  return (
    <>
      <PageHeader title={name} parent={{ label: t("Users"), to: { page: "users" } }}>
        <Link to={{ page: "audit", filter: { author: name } }} className="button">
          {t("Their changes")}
        </Link>
        {data && !data.isOnlyAdministrator && (
          <button type="button" className="button danger" onClick={() => setIsDeleting(true)}>
            {t("Delete")}
          </button>
        )}
      </PageHeader>
      <Tabs
        tabs={[
          { label: t("Profile"), to: { page: "user", name }, isCurrent: !isRoleTab },
          { label: t("Role"), to: { page: "user", name, tab: "role" }, isCurrent: isRoleTab },
        ]}
      />
      {error && <ErrorNotice error={error} />}
      {!user && !error && <Loading />}
      {data && isRoleTab && <RoleForm {...data} onSaved={onSaved} />}
      {user && (
        // It keeps its changes behind the other tab.
        <div hidden={isRoleTab}>
          {user.external ? (
            <>
              {identity(user) && <p>{identity(user)}</p>}
              <p className="hint">{t("The identity provider manages this account.")}</p>
            </>
          ) : (
            <>
              <ProfileForm user={user} onSaved={onSaved} />
              {user.authenticator && <LostAuthenticator name={name} onRemoved={reload} />}
            </>
          )}
        </div>
      )}
      {isDeleting && (
        <DeleteDialog
          name={name}
          consequence={t("Their sessions and their tokens stop working now.")}
          onDelete={remove}
          onClose={() => setIsDeleting(false)}
        />
      )}
    </>
  );
}

function ProfileForm({ user, onSaved }: { user: User; onSaved(): void }) {
  const { t } = useI18n();
  const api = useApi();
  const { name } = user;
  const [profile, setProfile] = useState<Profile>({
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
  });
  const [password, setPassword] = useState("");

  const { onSubmit, onChange, error, busy } = useSubmit(async () => {
    // Saving replaces the rights: those of now, not those of when the page opened.
    const { administrator, roles } = await api.user(name);
    await api.updateUser(name, { ...profile, administrator, roles, password: password || undefined });
    setPassword("");
    onSaved();
  });

  return (
    <form className="small-form" onSubmit={onSubmit} onChange={onChange}>
      {error && <ErrorNotice error={error} />}
      <ProfileFields profile={profile} onChange={setProfile} />
      <NewPasswordField
        label={t("New password, if they lost it")}
        forAdministrator={user.administrator}
        value={password}
        onChange={setPassword}
      />
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Save")}
      </button>
    </form>
  );
}
