import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { Profile, Rights, User } from "../api/types";
import { useResource } from "../api/useResource";
import { Link, navigate } from "../app/router";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { NewPasswordField } from "../ui/NewPasswordField";
import { PageHeader } from "../ui/PageHeader";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";
import { ProfileFields } from "./ProfileFields";
import { identity } from "./profile";
import { RightsFields } from "./RightsFields";
import { RightsSummary } from "./RightsSummary";

export function UserPage({ name }: { name: string }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { data: user, error } = useResource(name, () => api.user(name));
  const [isDeleting, setIsDeleting] = useState(false);

  const remove = async () => {
    await api.deleteUser(name);
    notify(t("{name} is deleted.", { name }));
    navigate({ page: "users" }, { replace: true });
  };

  return (
    <>
      <PageHeader title={name} parent={{ label: t("Users"), to: { page: "users" } }}>
        <Link to={{ page: "audit", filter: { author: name } }} className="button">
          {t("Their changes")}
        </Link>
        {user && (
          <button type="button" className="button danger" onClick={() => setIsDeleting(true)}>
            {t("Delete")}
          </button>
        )}
      </PageHeader>
      {error && <ErrorNotice error={error} />}
      {!user && !error && <Loading />}
      {user?.external && (
        <>
          {identity(user) && <p>{identity(user)}</p>}
          <p>
            <RightsSummary rights={user} />
          </p>
          <p className="hint">
            {t(
              "The identity provider manages this account. Its rights are those of its groups, read again at each sign in.",
            )}
          </p>
        </>
      )}
      {user && !user.external && <UserForm user={user} />}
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

function UserForm({ user }: { user: User }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const account = useAccount();
  const { name } = user;
  const [rights, setRights] = useState<Rights>({ administrator: user.administrator, roles: user.roles });
  const [profile, setProfile] = useState<Profile>({
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
  });
  const [password, setPassword] = useState("");

  const { onSubmit, onChange, error, busy } = useSubmit(async () => {
    await api.updateUser(name, { ...profile, ...rights, password: password || undefined });
    setPassword("");
    notify(t("{name} is saved.", { name }));
    if (name === account.name) account.reload();
  });

  return (
    <form className="small-form" onSubmit={onSubmit} onChange={onChange}>
      {error && <ErrorNotice error={error} />}
      <ProfileFields profile={profile} onChange={setProfile} />
      <RightsFields rights={rights} onChange={setRights} />
      <NewPasswordField label={t("New password, if they lost it")} value={password} onChange={setPassword} />
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Save")}
      </button>
    </form>
  );
}
