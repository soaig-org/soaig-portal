import { useState } from "react";
import { useApi } from "../api/session";
import type { LiveFilter, StoredObject } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { ErrorNotice } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { WorkspaceFilter } from "../workspaces/WorkspaceFilter";
import { LiveTable } from "./LiveTable";
import { useLiveRequests } from "./useLiveRequests";

/** The requests as they arrive. The gateways only capture them while this is on screen. */
export function LiveRequests({ cluster }: { cluster?: string }) {
  const { t, number } = useI18n();
  const [chosen, setChosen] = useState<LiveFilter>({});
  const { requests, skipped, error, isPlaying, setPlaying, reset } = useLiveRequests({
    ...(cluster && { cluster }),
    ...chosen,
  });
  return (
    <div className="live">
      <div className="live-controls">
        <LiveFilters filter={chosen} onChange={setChosen} />
        <div>
          <button type="button" className="button" onClick={() => setPlaying(!isPlaying)}>
            <Icon name={isPlaying ? "pause" : "play"} /> {isPlaying ? t("Pause") : t("Play")}
          </button>
          <button type="button" className="button" onClick={reset}>
            <Icon name="reset" /> {t("Reset")}
          </button>
        </div>
      </div>
      {error && <ErrorNotice error={error} />}
      {requests.length > 0 ? (
        <LiveTable requests={requests} />
      ) : (
        <div className="empty">
          <h2>{isPlaying ? t("Waiting for requests") : t("Paused")}</h2>
          <p>
            {isPlaying
              ? t("Each request appears here within three seconds of its answer.")
              : t("The requests that pass now will not be shown. Play starts again from that moment.")}
          </p>
        </div>
      )}
      {skipped > 0 && (
        <p className="hint">
          {t("Requests not shown: {count}. With a lot of traffic, each gateway only sends some of them.", {
            count: number(skipped),
          })}
        </p>
      )}
    </div>
  );
}

interface LiveFiltersProps {
  filter: LiveFilter;
  onChange(filter: LiveFilter): void;
}

function LiveFilters({ filter: { workspace, service, route }, onChange }: LiveFiltersProps) {
  const { t } = useI18n();
  const api = useApi();
  const { data } = useResource(workspace ?? "", async () =>
    workspace
      ? Promise.all([api.list(workspace, "services"), api.list(workspace, "routes")])
      : ([[], []] as StoredObject[][]),
  );
  const [services = [], routes = []] = data ?? [];
  return (
    <>
      <WorkspaceFilter value={workspace} onChange={(name) => onChange(name ? { workspace: name } : {})} />
      <NameSelect
        label={t("Service")}
        every={t("Every service")}
        value={service}
        objects={services}
        onChange={(name) => onChange({ workspace, ...(name && { service: name }) })}
      />
      <NameSelect
        label={t("Route")}
        every={t("Every route")}
        value={route}
        objects={routes.filter((candidate) => !service || candidate.service === service)}
        onChange={(name) =>
          onChange({ workspace, ...(service && { service }), ...(name && { route: name }) })
        }
      />
    </>
  );
}

interface NameSelectProps {
  label: string;
  /** The choice of all of them. */
  every: string;
  value?: string;
  objects: StoredObject[];
  onChange(name: string): void;
}

/** Waits for a workspace: two of them may use the same name. */
function NameSelect({ label, every, value, objects, onChange }: NameSelectProps) {
  return (
    <select
      aria-label={label}
      value={value ?? ""}
      disabled={objects.length === 0}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{every}</option>
      {objects.map(({ name }) => (
        <option key={name}>{name}</option>
      ))}
    </select>
  );
}
