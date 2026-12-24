import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { useI18n } from "../i18n";
import { useEscape } from "../ui/useEscape";
import type { Rate } from "./traffic";

export interface ChartPoint extends Rate {
  at: number;
}

const WIDTH = 1000;
const HEIGHT = 200;
/** A shorter history leaves the start of the chart empty, instead of stretching two points. */
const SHORTEST_SPAN = 5 * 60 * 1000;

/** Requests per second over time. The pointer or the arrow keys read a point. */
export function TrafficChart({ points }: { points: ChartPoint[] }) {
  const { t, number, language } = useI18n();
  const [selected, setSelected] = useState<number | null>(null);
  useEscape(selected !== null, () => setSelected(null));

  const last = points.at(-1);
  if (!last || points.length < 2) {
    return (
      <p className="chart-empty">
        {t("The chart starts with the second report of a gateway, within 20 seconds.")}
      </p>
    );
  }

  const start = Math.min(points[0]?.at ?? last.at, last.at - SHORTEST_SPAN);
  const top = niceCeiling(Math.max(...points.map(({ total }) => total)));
  const x = (point: ChartPoint) => ((point.at - start) / (last.at - start)) * WIDTH;
  const y = (point: ChartPoint) => HEIGHT - (point.total / top) * HEIGHT;
  const line = points.map((point) => `${x(point).toFixed(1)},${y(point).toFixed(1)}`).join(" ");

  const time = (at: number) => new Date(at).toLocaleTimeString(language);
  const rate = (value: number) => t("{rate} req/s", { rate: number(value, { maximumFractionDigits: 1 }) });

  const point = selected === null ? undefined : points[Math.min(selected, points.length - 1)];

  const follow = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const position = ((event.clientX - box.left) / box.width) * WIDTH;
    const distances = points.map((candidate) => Math.abs(x(candidate) - position));
    setSelected(distances.indexOf(Math.min(...distances)));
  };
  const move = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setSelected(Math.max(0, Math.min(points.length - 1, (selected ?? points.length - 1) + step)));
  };

  return (
    <div className="chart">
      <div
        className="chart-plot"
        role="slider"
        tabIndex={0}
        aria-label={t("Requests per second")}
        aria-valuemin={0}
        aria-valuemax={points.length - 1}
        aria-valuenow={selected ?? points.length - 1}
        aria-valuetext={`${time((point ?? last).at)}, ${rate((point ?? last).total)}`}
        onPointerMove={follow}
        onPointerLeave={() => setSelected(null)}
        onKeyDown={move}
        onBlur={() => setSelected(null)}
      >
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          <path className="chart-grid" d={`M0 0H${WIDTH}M0 ${HEIGHT / 2}H${WIDTH}M0 ${HEIGHT}H${WIDTH}`} />
          <polygon
            className="chart-area"
            points={`${x(points[0] ?? last)},${HEIGHT} ${line} ${WIDTH},${HEIGHT}`}
          />
          <polyline className="chart-line" points={line} />
        </svg>
        <span className="chart-scale">{rate(top)}</span>
        {point && (
          <>
            <span className="chart-cursor" style={{ left: `${(x(point) / WIDTH) * 100}%` }} />
            <span
              className="chart-dot"
              style={{ left: `${(x(point) / WIDTH) * 100}%`, top: `${(y(point) / HEIGHT) * 100}%` }}
            />
            <div
              className="chart-tip"
              data-side={x(point) > WIDTH / 2 ? "left" : "right"}
              style={{ left: `${(x(point) / WIDTH) * 100}%` }}
            >
              <strong>{rate(point.total)}</strong>
              <span>{t("{rate} of errors 5xx", { rate: rate(point.errors) })}</span>
              <span>{time(point.at)}</span>
            </div>
          </>
        )}
      </div>
      <div className="chart-times" aria-hidden="true">
        <span>{time(start)}</span>
        <span>{time(last.at)}</span>
      </div>
    </div>
  );
}

/** The next 1, 2 or 5 followed by zeros. */
export function niceCeiling(value: number): number {
  if (value <= 1) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const factor = [1, 2, 5, 10].find((candidate) => candidate * magnitude >= value) ?? 10;
  return factor * magnitude;
}
