import type { ReactNode } from "react";
import { useApi } from "../api/session";
import type { Workspace } from "../api/types";
import { useResource } from "../api/useResource";
import { Link, navigate, type Route } from "../app/router";
import type { Difference } from "../audit/differences";
import { useI18n } from "../i18n";
import { KIND_DESCRIPTIONS } from "../objects/kinds";
import { Badge } from "../ui/Badge";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { WorkspaceOptions } from "../workspaces/WorkspaceOptions";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { TypeBadge } from "../workspaces/WorkspaceType";
import { compareObjects, compareSettings, type Gap, type SettingsTab } from "./comparison";
import { readObjects } from "./declaration";

/** What differs between two workspaces, such as production and staging. It changes nothing. */
export function ComparePage({ workspace, other }: { workspace: string; other?: string }) {
  const { t } = useI18n();
  const { workspaces, error } = useWorkspaces();
  const names = (workspaces ?? []).map(({ name }) => name).filter((name) => name !== workspace);
  // Without any choice to make, the comparison starts at once.
  const chosen = other ?? (names.length === 1 ? names[0] : undefined);
  const [left, right] = [workspace, chosen].map((name) => workspaces?.find((one) => one.name === name));
  return (
    <>
      <PageHeader
        title={t("Compare two workspaces")}
        parent={{ label: t("Configuration"), to: { page: "configuration", workspace } }}
      />
      <p className="summary">
        {t("What exists in only one of them, and the settings that differ. Nothing is changed.")}
      </p>
      {error && <ErrorNotice error={error} />}
      {!workspaces && !error && <Loading />}
      {workspaces && (
        <div className="comparison">
          <div className="field">
            <label htmlFor="compared">{t("Compare {name} with", { name: workspace })}</label>
            <select
              id="compared"
              value={chosen ?? ""}
              onChange={(e) => navigate({ page: "compare", workspace, other: e.target.value })}
            >
              {!chosen && <option value="">{t("Choose a workspace")}</option>}
              {chosen && !names.includes(chosen) && <option>{chosen}</option>}
              <WorkspaceOptions names={names} />
            </select>
          </div>
          {left && right && <Comparison left={left} right={right} />}
          {chosen && !(left && right) && (
            <Notice tone="critical">
              {t("One of these workspaces does not exist, or you may not read it.")}
            </Notice>
          )}
        </div>
      )}
    </>
  );
}

interface Pair {
  left: Workspace;
  right: Workspace;
}

function Comparison({ left, right }: Pair) {
  const { t } = useI18n();
  const api = useApi();
  const { data, error } = useResource(JSON.stringify([left.name, right.name]), () =>
    Promise.all([readObjects(api, left.name), readObjects(api, right.name)]),
  );
  if (error) return <ErrorNotice error={error} />;
  if (!data) return <Loading />;

  const [lefts, rights] = data;
  const kinds = lefts
    .map(({ kind, objects }, i) => ({ kind, gaps: compareObjects(objects, rights[i]?.objects ?? []) }))
    .filter(({ gaps }) => gaps.length > 0);
  const settings = compareSettings(left, right);
  return (
    <>
      {kinds.length + settings.length === 0 && (
        <div className="empty">
          <h2>{t("No difference")}</h2>
          <p>{t("These two workspaces have the same configuration.")}</p>
        </div>
      )}
      {settings.length > 0 && (
        <ComparisonTable title={t("Workspace")} left={left} right={right}>
          {settings.map(({ tab, fields }) => (
            <FieldRows
              key={tab}
              name={t(TAB_TITLES[tab])}
              to={{ page: "workspace", workspace: left.name, tab }}
              fields={fields}
            />
          ))}
        </ComparisonTable>
      )}
      {kinds.map(({ kind, gaps }) => (
        <ComparisonTable key={kind} title={t(KIND_DESCRIPTIONS[kind].title)} left={left} right={right}>
          {gaps.map((gap) => {
            const workspace = gap.on === "right" ? right.name : left.name;
            const to: Route = { page: "edit", workspace, kind, name: gap.name };
            return gap.on === "both" ? (
              <FieldRows key={gap.name} name={gap.name} to={to} fields={gap.fields} />
            ) : (
              <MissingRow key={gap.name} name={gap.name} to={to} on={gap.on} />
            );
          })}
        </ComparisonTable>
      ))}
      <p className="hint">
        {t(
          "The type, the manager, the certificates that you added, the alerts and the status page are not compared.",
        )}
      </p>
    </>
  );
}

const TAB_TITLES: Record<SettingsTab, string> = {
  domains: "Domains",
  certificates: "Certificates",
  "allowed-plugins": "Allowed plugins",
};

function ComparisonTable({ title, left, right, children }: Pair & { title: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="table-scroll">
      <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>{t("Name")}</th>
            <th>{t("Field")}</th>
            {[left, right].map(({ name, type }) => (
              <th key={name}>
                {name} <TypeBadge type={type} />
              </th>
            ))}
          </tr>
        </thead>
        {children}
      </table>
    </div>
  );
}

interface RowsProps {
  name: string;
  /** Where to change it. */
  to: Route;
}

function FieldRows({ name, to, fields }: RowsProps & { fields: Difference[] }) {
  return (
    <tbody>
      {fields.map(({ path, before, after }, i) => (
        <tr key={path}>
          {i === 0 && (
            <th scope="rowgroup" rowSpan={fields.length}>
              <Link to={to}>{name}</Link>
            </th>
          )}
          <td>
            <code>{path}</code>
          </td>
          <Value value={before} />
          <Value value={after} />
        </tr>
      ))}
    </tbody>
  );
}

function Value({ value }: { value?: string }) {
  const { t } = useI18n();
  return <td>{value === undefined ? <span className="hint">{t("Not set")}</span> : value}</td>;
}

function MissingRow({ name, to, on }: RowsProps & { on: Gap["on"] }) {
  const { t } = useI18n();
  const missing = <Badge tone="warning">{t("Missing")}</Badge>;
  return (
    <tbody>
      <tr>
        <th scope="row">
          <Link to={to}>{name}</Link>
        </th>
        <td />
        <td>{on === "left" ? t("Present") : missing}</td>
        <td>{on === "right" ? t("Present") : missing}</td>
      </tr>
    </tbody>
  );
}
