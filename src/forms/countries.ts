import type { Language } from "../i18n";

/** Stands for the addresses whose country is not known. */
export const UNKNOWN_COUNTRY = "XX";

const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const CODES = ALPHABET.flatMap((first) => ALPHABET.map((second) => first + second));
/** Codes that browsers name, and that are not countries: unions, tests of translations, unknown region. */
const NOT_COUNTRIES = new Set(["EU", "EZ", "QO", "UN", "XA", "XB", "ZZ"]);

/** A former code, such as UK, becomes another one. */
const isCurrent = (code: string) => new Intl.Locale(`und-${code}`).region === code;

/** Names of the countries by code of two letters, in alphabetical order. The browser knows them. */
export function countryNames(language: Language): Map<string, string> {
  const names = new Intl.DisplayNames(language, { type: "region", fallback: "none" });
  return new Map(
    CODES.filter((code) => !NOT_COUNTRIES.has(code) && isCurrent(code))
      .map((code) => [code, names.of(code) ?? ""] as const)
      .filter(([, name]) => name)
      .sort(([, a], [, b]) => a.localeCompare(b, language)),
  );
}
