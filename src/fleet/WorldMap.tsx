import type { CSSProperties, ReactNode } from "react";
import { useEscape } from "../ui/useEscape";
import type { CountryRequests } from "./countries";
import { LAND, MAP_HEIGHT, MAP_WIDTH, PLACES } from "./worldMap";

/** Radius of the largest disc, in percents of the size of the map. */
const LARGEST = 4.5;

interface WorldMapProps<T> {
  /** The largest come first, so that the small ones stay on top of them. */
  countries: T[];
  selected?: string;
  /** Follows the pointer. */
  onSelect(code?: string): void;
  /** Follows the clicks. */
  onChoose?(code: string): void;
  describe(country: T): ReactNode;
}

/** A disc on each country, whose area grows with its requests. The table beside it says and does the same. */
export function WorldMap<T extends CountryRequests>({
  countries,
  selected,
  onSelect,
  onChoose,
  describe,
}: WorldMapProps<T>) {
  const discs = countries.flatMap((country) => {
    const place = PLACES[country.code];
    return place ? [{ country, left: (place[0] / MAP_WIDTH) * 100, top: (place[1] / MAP_HEIGHT) * 100 }] : [];
  });
  const most = discs[0]?.country.requests || 1;
  const tip = discs.find(({ country }) => country.code === selected);
  useEscape(Boolean(tip), () => onSelect(undefined));
  return (
    <div className="world" aria-hidden="true">
      <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} aria-hidden="true">
        <path d={LAND} />
      </svg>
      {/* Apart from the land, for a smallest disc that does not shrink with the map. */}
      <svg className="world-discs" data-clickable={Boolean(onChoose)} aria-hidden="true">
        {discs.map(({ country, left, top }) => (
          <circle
            key={country.code}
            cx={`${left}%`}
            cy={`${top}%`}
            data-selected={country.code === selected}
            style={{ "--radius": `${Math.sqrt(country.requests / most) * LARGEST}%` } as CSSProperties}
            onPointerEnter={() => onSelect(country.code)}
            onPointerLeave={() => onSelect(undefined)}
            onPointerUp={onChoose && (() => onChoose(country.code))}
          />
        ))}
      </svg>
      {tip && (
        <div
          className="chart-tip"
          data-side={tip.left > 50 ? "left" : "right"}
          style={{ left: `${tip.left}%`, top: `${tip.top}%` }}
        >
          {describe(tip.country)}
        </div>
      )}
    </div>
  );
}
