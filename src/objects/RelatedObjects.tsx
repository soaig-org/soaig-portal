import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { Kind } from "../api/types";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { ErrorNotice } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { KIND_DESCRIPTIONS } from "./kinds";
import { ObjectTable } from "./ObjectTable";

interface Relation {
  /** The objects to show. */
  kind: Kind;
  /** Their field that holds the name of the current object. */
  field: string;
}

const RELATIONS: Record<Kind, Relation[]> = {
  services: [
    { kind: "routes", field: "service" },
    { kind: "plugins", field: "service" },
  ],
  routes: [{ kind: "plugins", field: "route" }],
  upstreams: [{ kind: "services", field: "upstream" }],
  consumers: [
    { kind: "keys", field: "consumer" },
    { kind: "plugins", field: "consumer" },
  ],
  keys: [],
  plugins: [],
};

/** Lists the objects that refer to this one: the routes of a service, the keys of a consumer… */
export function RelatedObjects({ workspace, kind, name }: { workspace: string; kind: Kind; name: string }) {
  return RELATIONS[kind].map((relation) => (
    <RelatedList key={relation.kind} workspace={workspace} name={name} {...relation} />
  ));
}

function RelatedList({ workspace, name, kind, field }: Relation & { workspace: string; name: string }) {
  const { t } = useI18n();
  const api = useApi();
  const { mayEdit } = useAccount();
  const { data = [], error, reload } = useResource(`${workspace}/${kind}`, () => api.list(workspace, kind));
  const related = data.filter((object) => object[field] === name);
  const { title, create } = KIND_DESCRIPTIONS[kind];
  return (
    <section className="related">
      <header>
        <h2>{t(title)}</h2>
        {mayEdit(workspace) && (
          <Link to={{ page: "new", workspace, kind, preset: { [field]: name } }} className="button small">
            <Icon name="plus" /> {t(create)}
          </Link>
        )}
      </header>
      {error && <ErrorNotice error={error} />}
      {related.length > 0 && (
        <ObjectTable workspace={workspace} kind={kind} objects={related} reload={reload} />
      )}
    </section>
  );
}
