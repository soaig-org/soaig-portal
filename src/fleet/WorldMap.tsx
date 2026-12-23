import type { CSSProperties, ReactNode } from "react";
import type { CountryRequests } from "./countries";
import { LAND, MAP_HEIGHT, MAP_WIDTH, PLACES } from "./worldMap";

/** Radius of the largest disc, in percents of the size of the map. */
const LARGEST = 4.5;

interface WorldMapProps {
  countries: CountryRequests[];
  selected?: string;
  onSelect(code?: string): void;
  describe(country: CountryRequests): ReactNode;
}

/** A disc on each country, whose area grows with its requests. The table beside it says the same in words. */
export function WorldMap({ countries, selected, onSelect, describe }: WorldMapProps) {
  // The largest come first, so that the small ones stay on top of them.
  const discs = countries.flatMap((country) => {
    const place = country.code && PLACES[country.code];
    return place ? [{ country, left: (place[0] / MAP_WIDTH) * 100, top: (place[1] / MAP_HEIGHT) * 100 }] : [];
  });
  const most = discs[0]?.country.requests ?? 1;
  const tip = discs.find(({ country }) => country.code === selected);
  return (
    <div className="world" aria-hidden="true">
      <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} aria-hidden="true">
        <path d={LAND} />
      </svg>
      {/* Apart from the land, for a smallest disc that does not shrink with the map. */}
      <svg className="world-discs" aria-hidden="true">
        {discs.map(({ country, left, top }) => (
          <circle
            key={country.code}
            cx={`${left}%`}
            cy={`${top}%`}
            data-selected={country.code === selected}
            style={{ "--radius": `${Math.sqrt(country.requests / most) * LARGEST}%` } as CSSProperties}
            onPointerEnter={() => onSelect(country.code)}
            onPointerLeave={() => onSelect(undefined)}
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
