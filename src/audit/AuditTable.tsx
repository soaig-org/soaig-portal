import { useState } from "react";
import { type AuditEntry, KINDS } from "../api/types";
import { Link, type Route } from "../app/router";
import { useI18n } from "../i18n";
import { ActionBadge } from "../ui/ActionBadge";
import { Dialog } from "../ui/Dialog";
import { ScrollTable } from "../ui/ScrollTable";
import { differences } from "./differences";

export function AuditTable({ entries }: { entries: AuditEntry[] }) {
  const { t, date } = useI18n();
  const [shown, setShown] = useState<AuditEntry>();
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{t("Date")}</th>
            <th>{t("Author")}</th>
            <th>{t("Action")}</th>
            <th>{t("Object")}</th>
            <th>{t("Workspace")}</th>
            <td />
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td className="nowrap">{date(entry.at)}</td>
              <td>{entry.author}</td>
              <td>
                <ActionBadge action={entry.action} />
              </td>
              <td>
                <ObjectLink entry={entry} />
              </td>
              <td>{entry.workspace ?? "–"}</td>
              <td className="row-actions">
                {(entry.before || entry.after) && (
                  <button
                    type="button"
                    className="button small"
                    aria-label={t("Details of {name}", { name: `${entry.kind}/${entry.name}` })}
                    onClick={() => setShown(entry)}
                  >
                    {t("Details")}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown && <EntryDialog entry={shown} onClose={() => setShown(undefined)} />}
    </div>
  );
}

function ObjectLink({ entry }: { entry: AuditEntry }) {
  const label = (
    <code>
      {entry.kind}/{entry.name}
    </code>
  );
  const route = entry.action === "delete" ? undefined : routeOf(entry);
  return route ? <Link to={route}>{label}</Link> : label;
}

const CERTIFICATE_KINDS: AuditEntry["kind"][] = [
  "certificate",
  "client_authority",
  "client_certificate",
  "server_authority",
  "server_certificate",
  "server_renewal",
];

function routeOf({ kind, name, workspace }: AuditEntry): Route | undefined {
  if (kind === "user" || kind === "group" || kind === "cluster") return { page: kind, name };
  if (kind === "join_token") return { page: "new-gateway" };
  if (kind === "alerts")
    return workspace ? { page: "workspace", workspace, tab: "alerts" } : { page: "alerts" };
  if (kind === "status_page" && workspace) return { page: "workspace", workspace, tab: "status-page" };
  if (CERTIFICATE_KINDS.includes(kind) && workspace)
    return { page: "workspace", workspace, tab: "certificates" };
  if (kind === "sign_up") return { page: "sign-up" };
  if (kind === "second_factor") return { page: "second-factor" };
  if (kind === "installed_plugin") return { page: "marketplace" };
  const collection = KINDS.find((candidate) => candidate === `${kind}s`);
  return collection && workspace ? { page: "edit", workspace, kind: collection, name } : undefined;
}

/** What the change did, field by field. */
function EntryDialog({ entry, onClose }: { entry: AuditEntry; onClose(): void }) {
  const { t, date } = useI18n();
  const { kind, name, author, at, before, after } = entry;
  return (
    <Dialog title={`${kind}/${name}`} onClose={onClose}>
      <p className="hint">{t("{author}, {date}", { author, date: date(at) })}</p>
      <div className="differences">
        <ScrollTable label={`${kind}/${name}`}>
          <table>
            <thead>
              <tr>
                <th>{t("Field")}</th>
                {before && <th>{t("Before")}</th>}
                {after && <th>{t("After")}</th>}
              </tr>
            </thead>
            <tbody>
              {differences(before, after).map((field) => (
                <tr key={field.path}>
                  <th scope="row">
                    <code>{field.path}</code>
                  </th>
                  {before && <td>{field.before ?? "–"}</td>}
                  {after && <td>{field.after ?? "–"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollTable>
      </div>
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t("Close")}
        </button>
      </div>
    </Dialog>
  );
}
