import { useApi } from "../api/session";
import { PROVIDED_KINDS, type ProvidedKind, type ProvidedObject } from "../api/types";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { ScrollTable } from "../ui/ScrollTable";
import { addressOf, KIND_DESCRIPTIONS, matchOf } from "./kinds";

interface Props {
  workspace: string;
  /** Only what this plugin brings. */
  plugin?: string;
  /** Only the objects of this kind. */
  kind?: ProvidedKind;
}

/** What Soaig created for the plugins, to read only: it changes and disappears with them. */
export function ProvidedObjects({ workspace, plugin, kind }: Props) {
  const { t } = useI18n();
  const api = useApi();
  // Every change of the configuration gives a new version.
  const { gateways } = useFleet();
  const { data } = useResource(`${workspace}/${gateways?.snapshot_version}`, () => api.provided(workspace));
  const rows = PROVIDED_KINDS.filter((candidate) => !kind || candidate === kind).flatMap((candidate) =>
    (data?.[candidate] ?? [])
      .filter((object) => !plugin || object.provided_by === plugin)
      .map((object) => ({ kind: candidate, object })),
  );
  if (rows.length === 0) return null;
  const title = plugin ? t("Created by this plugin") : t("Created by plugins");
  return (
    <section className="related">
      <header>
        <h2>{title}</h2>
      </header>
      <p className="hint">{t("Soaig keeps these in step with the plugin, and removes them with it.")}</p>
      <ScrollTable label={title}>
        <table>
          <thead>
            <tr>
              <th>{t("Name")}</th>
              {!kind && <th>{t("Kind")}</th>}
              <th>{t("Details")}</th>
              {!plugin && <th>{t("Plugin")}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ kind: rowKind, object }) => (
              <tr key={object.id}>
                <th scope="row">{object.name}</th>
                {!kind && <td>{t(KIND_DESCRIPTIONS[rowKind].one)}</td>}
                <td>
                  <code>{DETAILS[rowKind](object)}</code>
                </td>
                {!plugin && (
                  <td>
                    <Link to={{ page: "edit", workspace, kind: "plugins", name: object.provided_by }}>
                      {object.provided_by}
                    </Link>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollTable>
    </section>
  );
}

const DETAILS: Record<ProvidedKind, (object: ProvidedObject) => string> = {
  services: addressOf,
  routes: matchOf,
  plugins: ({ plugin }) => String(plugin),
};
