import { useApi } from "../api/session";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { RightsSummary } from "../users/RightsSummary";

/** The groups that give rights, when the control plane has an identity provider. */
export function Groups() {
  const api = useApi();
  const { data: methods } = useResource("methods", () => api.signInMethods());
  const provider = methods?.oidc?.name;
  return provider ? <GroupList provider={provider} /> : null;
}

function GroupList({ provider }: { provider: string }) {
  const { t } = useI18n();
  const api = useApi();
  const { data: groups = [], error } = useResource("groups", () => api.groups());
  return (
    <section className="related">
      <header>
        <h2>{t("Groups of {provider}", { provider })}</h2>
        <Link to={{ page: "group" }} className="button small">
          <Icon name="plus" /> {t("New group")}
        </Link>
      </header>
      <p className="summary">
        {t("Whoever signs in with {provider} gets the rights of their groups. They add up.", { provider })}
      </p>
      {error && <ErrorNotice error={error} />}
      {groups.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{t("Name")}</th>
                <th>{t("Rights")}</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <tr key={group.name}>
                  <th scope="row">
                    <Link to={{ page: "group", name: group.name }}>{group.name}</Link>
                  </th>
                  <td>
                    <RightsSummary rights={group} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
