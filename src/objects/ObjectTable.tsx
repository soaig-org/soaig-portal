import { useApi } from "../api/session";
import type { Kind, StoredObject } from "../api/types";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { useI18n } from "../i18n";
import { KIND_DESCRIPTIONS } from "./kinds";
import { useDisabledServices } from "./useDisabledServices";

interface Props {
  workspace: string;
  kind: Kind;
  objects: StoredObject[];
  /** Reads the objects again, after a change made from the table. */
  reload(): void;
}

export function ObjectTable({ workspace, kind, objects, reload }: Props) {
  const i18n = useI18n();
  const { t, ago } = i18n;
  const api = useApi();
  const { data: manifests = [] } = useResource(`manifests of ${kind}`, async () =>
    kind === "plugins" ? api.pluginManifests() : [],
  );
  const disabledServices = useDisabledServices(workspace, kind);
  const { columns } = KIND_DESCRIPTIONS[kind];
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{t("Name")}</th>
            {columns.map(({ title }) => (
              <th key={title}>{t(title)}</th>
            ))}
            <th>{t("Changed")}</th>
          </tr>
        </thead>
        <tbody>
          {objects.map((object) => (
            <tr key={object.id}>
              <th scope="row">
                <Link to={{ page: "edit", workspace: object.workspace, kind, name: object.name }}>
                  {object.name}
                </Link>
              </th>
              {columns.map(({ title, cell }) => (
                <td key={title}>{cell(object, i18n, { reload, disabledServices, manifests }) || "–"}</td>
              ))}
              <td>{ago(object.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
