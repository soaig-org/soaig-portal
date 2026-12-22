import { type KeyboardEvent, useState } from "react";
import { niceCeiling } from "../fleet/TrafficChart";
import { useI18n } from "../i18n";
import type { Hour } from "./security";

/** Suspicious requests by hour. The pointer or the arrow keys read an hour. */
export function AttackChart({ hours }: { hours: Hour[] }) {
  const { t, number, language } = useI18n();
  const [selected, setSelected] = useState<number | null>(null);

  const top = niceCeiling(Math.max(...hours.map(({ passed, refused }) => passed + refused)));
  const last = hours.length - 1;
  const time = (at = 0) => new Date(at).toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });
  const describe = ({ passed, refused }: Hour) => [
    t("{count} let through", { count: number(passed) }),
    t("{count} refused", { count: number(refused) }),
  ];
  const read = hours[selected ?? last];
  const shown = selected === null ? undefined : hours[selected];

  const move = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setSelected(Math.max(0, Math.min(last, (selected ?? last) + step)));
  };

  return (
    <div className="chart">
      <ul className="chart-legend">
        <li data-series="passed">{t("Let through")}</li>
        <li data-series="refused">{t("Refused")}</li>
      </ul>
      <div
        className="chart-plot chart-columns"
        role="slider"
        tabIndex={0}
        aria-label={t("Suspicious requests by hour")}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={selected ?? last}
        aria-valuetext={read && [time(read.at), ...describe(read)].join(", ")}
        onPointerLeave={() => setSelected(null)}
        onKeyDown={move}
        onBlur={() => setSelected(null)}
      >
        {hours.map((hour, index) => (
          <div
            key={hour.at}
            className="chart-column"
            data-selected={index === selected}
            onPointerEnter={() => setSelected(index)}
          >
            {(["refused", "passed"] as const).map(
              (series) =>
                hour[series] > 0 && (
                  <span
                    key={series}
                    data-series={series}
                    style={{ height: `${(hour[series] / top) * 100}%` }}
                  />
                ),
            )}
          </div>
        ))}
        <span className="chart-scale">{number(top)}</span>
        {shown && selected !== null && (
          <div
            className="chart-tip"
            data-side={selected > last / 2 ? "left" : "right"}
            style={{ left: `${((selected + 0.5) / hours.length) * 100}%` }}
          >
            <strong>{time(shown.at)}</strong>
            {describe(shown).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
        )}
      </div>
      <div className="chart-times" aria-hidden="true">
        <span>{time(hours[0]?.at)}</span>
        <span>{t("now")}</span>
      </div>
    </div>
  );
}
