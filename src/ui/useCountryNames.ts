import { useCallback, useMemo } from "react";
import { countryNames, UNKNOWN_COUNTRY } from "../forms/countries";
import { useI18n } from "../i18n";

/** Names a country from its code of two letters, in the language of the user. */
export function useCountryNames(): (code: string) => string {
  const { t, language } = useI18n();
  const names = useMemo(() => countryNames(language), [language]);
  return useCallback(
    (code) => (code === UNKNOWN_COUNTRY ? t("Unknown country") : (names.get(code) ?? code)),
    [names, t],
  );
}
