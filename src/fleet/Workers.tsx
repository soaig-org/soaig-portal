import type { GatewayStatus, WorkerLoad } from "../api/types";
import { useI18n } from "../i18n";
import { Badge } from "../ui/Badge";

/** Load of each worker. Gateways before 0.4.0 do not send it. */
export function Workers({ load = [] }: { load?: GatewayStatus["worker_load"] }) {
  const { t } = useI18n();
  if (load.length === 0) return null;
  return (
    <section className="card">
      <h2>{t("Load of the workers")}</h2>
      <p className="hint">{t("Over the last minute. A worker uses one CPU at most.")}</p>
      {load.map((worker) => (
        <Worker key={worker.id} worker={worker} />
      ))}
    </section>
  );
}

function Worker({ worker }: { worker: WorkerLoad }) {
  const { t, number } = useI18n();
  const label = t("Worker {id}", { id: worker.id });
  const milliseconds = (seconds: number) =>
    number(seconds * 1000, {
      style: "unit",
      unit: "millisecond",
      maximumFractionDigits: seconds < 0.01 ? 1 : 0,
    });
  return (
    <div className="usage">
      <span>
        {label} {worker.saturated && <Badge tone="warning">{t("Full")}</Badge>}
      </span>
      <span>{number(worker.cpu, { style: "percent", maximumFractionDigits: 0 })}</span>
      <meter aria-label={label} value={worker.cpu} high={0.9} optimum={0} />
      <small className="hint">
        {t("Waiting time: {average} on average, {longest} at most", {
          average: milliseconds(worker.event_loop_lag),
          longest: milliseconds(worker.event_loop_lag_max),
        })}
      </small>
    </div>
  );
}
