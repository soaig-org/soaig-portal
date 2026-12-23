import { useState } from "react";
import type { Ban, Findings } from "../api/types";
import { WorldMap } from "../fleet/WorldMap";
import { useI18n } from "../i18n";
import { FirstItems } from "../ui/FirstItems";
import { useCountryNames } from "../ui/useCountryNames";
import { countriesOf } from "./security";

/** As many as the height of the map can hold. */
const SHOWN = 8;

interface AttacksByCountryProps {
  findings: Findings;
  bans: Ban[];
  /** The country whose attacks the page shows. */
  chosen?: string;
  onChoose(code?: string): void;
}

/** Where the attacks come from. Nothing shows until the plugin geoip has found a country. */
export function AttacksByCountry({ findings, bans, chosen, onChoose }: AttacksByCountryProps) {
  const { t, number } = useI18n();
  const nameOf = useCountryNames();
  const [pointed, setPointed] = useState<string>();
  const countries = countriesOf(findings, bans);
  if (countries.length === 0) return null;

  const someBans = countries.some(({ banned }) => banned > 0);
  const toggle = (code: string) => onChoose(code === chosen ? undefined : code);
  return (
    <section className="band countries">
      <h2>{t("Suspicious requests by country, in 24 hours")}</h2>
      <WorldMap
        countries={countries}
        selected={pointed ?? chosen}
        onSelect={setPointed}
        onChoose={toggle}
        describe={({ code, passed, refused, banned }) => (
          <>
            <strong>{nameOf(code)}</strong>
            <span>{t("{count} let through", { count: number(passed) })}</span>
            <span>{t("{count} refused", { count: number(refused) })}</span>
            {banned > 0 && <span>{t("Banned addresses: {count}", { count: number(banned) })}</span>}
          </>
        )}
      />
      <FirstItems items={countries} count={SHOWN}>
        {(shown) => (
          <table>
            <thead>
              <tr>
                <th>{t("Country")}</th>
                <th className="numeric">{t("Let through")}</th>
                <th className="numeric">{t("Refused")}</th>
                {someBans && <th className="numeric">{t("Banned addresses")}</th>}
              </tr>
            </thead>
            <tbody>
              {shown.map(({ code, passed, refused, banned }) => (
                <tr
                  key={code}
                  data-selected={code === (pointed ?? chosen)}
                  onPointerEnter={() => setPointed(code)}
                  onPointerLeave={() => setPointed(undefined)}
                >
                  <th scope="row">
                    <button type="button" aria-pressed={code === chosen} onClick={() => toggle(code)}>
                      {nameOf(code)}
                    </button>
                  </th>
                  <td className="numeric">{number(passed)}</td>
                  <td className="numeric">{number(refused)}</td>
                  {someBans && <td className="numeric">{number(banned)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </FirstItems>
    </section>
  );
}
