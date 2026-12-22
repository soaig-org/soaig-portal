import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { AuditEntry, AuditFilter } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { useWorkspaces } from "../workspaces/WorkspacesProvider";
import { AuditFilters } from "./AuditFilters";
import { AuditTable } from "./AuditTable";

export function AuditPage({ filter = {} }: { filter?: AuditFilter }) {
  const { t } = useI18n();
  const { readsEveryWorkspace } = useAccount();
  const { current } = useWorkspaces();
  // The log of every workspace is only for those who may read all of them.
  const applied = readsEveryWorkspace ? filter : { workspace: current, ...filter };
  return (
    <>
      <PageHeader title={t("Audit log")} />
      <p className="summary">{t("Who changed what, and when. Nobody can edit it.")}</p>
      <AuditFilters filter={applied} />
      <Entries key={applied.workspace} filter={applied} />
    </>
  );
}

function Entries({ filter }: { filter: AuditFilter }) {
  const { t } = useI18n();
  const api = useApi();
  const [older, setOlder] = useState<AuditEntry[]>([]);
  // Where the page that is loading starts. Absent for the first one.
  const [before, setBefore] = useState<number>();
  const { data: page, error } = useResource(`audit ${before}`, () => api.audit(filter, before));
  const entries = [...older, ...(page?.items ?? [])];

  const showOlder = () => {
    setOlder(entries);
    setBefore(page?.next);
  };

  return (
    <>
      {entries.length > 0 && <AuditTable entries={entries} />}
      {error && <ErrorNotice error={error} />}
      {!page && !error && <Loading />}
      {page && entries.length === 0 && <p className="hint">{t("No change matches.")}</p>}
      {page?.next && (
        <div className="form-footer">
          <button type="button" className="button" onClick={showOlder}>
            {t("Show older changes")}
          </button>
        </div>
      )}
    </>
  );
}
