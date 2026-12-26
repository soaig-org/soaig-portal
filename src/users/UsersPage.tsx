import { useApi } from "../api/session";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { Groups } from "../groups/Groups";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";
import { fullName } from "./profile";
import { RightsSummary } from "./RightsSummary";

export function UsersPage() {
  const { t, ago } = useI18n();
  const api = useApi();
  const { data: users, error } = useResource("users", () => api.users());
  const createLink = (
    <Link to={{ page: "new-user" }} className="button primary">
      <Icon name="plus" /> {t("New user")}
    </Link>
  );

  return (
    <>
      <PageHeader title={t("Users")}>{users && users.length > 0 && createLink}</PageHeader>
      <p className="summary">
        {t("Who signs in, and what they may do in each workspace.")}{" "}
        <Link to={{ page: "sign-up" }}>{t("Let people create their own account.")}</Link>{" "}
        <Link to={{ page: "second-factor" }}>{t("Require a second factor.")}</Link>
      </p>
      {error && <ErrorNotice error={error} />}
      {!users && !error && <Loading />}
      {users?.length === 0 && (
        <div className="empty">
          <h2>{t("No users yet")}</h2>
          <p>{t("Create yours, and keep the administrator token for emergencies.")}</p>
          {createLink}
        </div>
      )}
      {users && users.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{t("Username")}</th>
                <th>{t("Full name")}</th>
                <th>{t("Email")}</th>
                <th>{t("Rights")}</th>
                <th>{t("Last sign in")}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.name}>
                  <th scope="row">
                    <Link to={{ page: "user", name: user.name }}>{user.name}</Link>{" "}
                    {user.external && <Badge tone="neutral">{t("external")}</Badge>}
                  </th>
                  <td>{fullName(user) || "–"}</td>
                  <td>{user.email ?? "–"}</td>
                  <td>
                    <RightsSummary rights={user} />
                  </td>
                  <td>{user.last_seen_at ? ago(user.last_seen_at) : t("Never")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Groups />
    </>
  );
}
