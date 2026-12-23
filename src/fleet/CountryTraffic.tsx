import { useEffect, useMemo, useState } from "react";
import { useApi } from "../api/session";
import { useResource } from "../api/useResource";
import { countryNames } from "../forms/countries";
import { useI18n } from "../i18n";
import { ErrorNotice } from "../ui/Feedback";
import { FirstItems } from "../ui/FirstItems";
import { type CountryRequests, requestsByCountry } from "./countries";
import { WorldMap } from "./WorldMap";

// The gateways report every 10 seconds.
const PERIOD = 10_000;
/** As many as the height of the map can hold. */
const SHOWN = 8;

/** Where the requests come from. Nothing shows until the plugin geoip has counted some. */
export function CountryTraffic({ cluster }: { cluster?: string }) {
  const { t, number, language } = useI18n();
  const api = useApi();
  const [selected, setSelected] = useState<string>();
  const { data, error, reload } = useResource("countries", () => api.countries());
  useEffect(() => {
    const timer = setInterval(reload, PERIOD);
    return () => clearInterval(timer);
  }, [reload]);
  const names = useMemo(() => countryNames(language), [language]);

  if (error) return <ErrorNotice error={error} />;
  const countries = requestsByCountry(data ?? [], cluster);
  if (countries.length === 0) return null;

  const total = countries.reduce((sum, { requests }) => sum + requests, 0);
  const nameOf = (code?: string) => (code ? (names.get(code) ?? code) : t("Unknown country"));
  const shareOf = ({ requests }: CountryRequests) =>
    number(requests / total, { style: "percent", maximumFractionDigits: 1 });
  return (
    <section className="band countries">
      <h2>{t("Requests by country, in the last hour")}</h2>
      <WorldMap
        countries={countries}
        selected={selected}
        onSelect={setSelected}
        describe={(country) => (
          <>
            <strong>{nameOf(country.code)}</strong>
            <span>
              {t("{count} requests, {share}", { count: number(country.requests), share: shareOf(country) })}
            </span>
          </>
        )}
      />
      <FirstItems items={countries} count={SHOWN}>
        {(shown) => (
          <table>
            <thead>
              <tr>
                <th>{t("Country")}</th>
                <th className="numeric">{t("Requests")}</th>
                <th className="numeric">{t("Share")}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((country) => (
                <tr
                  key={country.code ?? ""}
                  data-selected={country.code !== undefined && country.code === selected}
                  onPointerEnter={() => setSelected(country.code)}
                  onPointerLeave={() => setSelected(undefined)}
                >
                  <th scope="row">{nameOf(country.code)}</th>
                  <td className="numeric">{number(country.requests)}</td>
                  <td className="numeric">{shareOf(country)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </FirstItems>
    </section>
  );
}
