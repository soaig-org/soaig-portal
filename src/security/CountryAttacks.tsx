import { useState } from "react";
import type { FindingRequest, Findings } from "../api/types";
import { useI18n } from "../i18n";
import { FirstItems } from "../ui/FirstItems";
import { useCountryNames } from "../ui/useCountryNames";
import { RequestDialog } from "./RequestDialog";
import { RequestTable, RouteTable } from "./SecurityTables";
import { fromCountry, routesOf } from "./security";

interface CountryAttacksProps {
  findings: Findings;
  country: string;
  onClose(): void;
}

/** The routes that a country attacks, and its last requests. */
export function CountryAttacks({ findings, country, onClose }: CountryAttacksProps) {
  const { t } = useI18n();
  const nameOf = useCountryNames();
  const [shown, setShown] = useState<FindingRequest>();
  const { counts, requests } = fromCountry(findings, country);
  const routes = routesOf({ counts });
  return (
    <>
      <div className="chosen-country">
        <h2>{nameOf(country)}</h2>
        <button type="button" className="button small" onClick={onClose}>
          {t("Every country")}
        </button>
      </div>
      {routes.length > 0 && <RouteTable routes={routes} />}
      <FirstItems items={requests}>
        {(items) => <RequestTable requests={items} everyRoute onShow={setShown} />}
      </FirstItems>
      {shown && <RequestDialog request={shown} onClose={() => setShown(undefined)} />}
    </>
  );
}
