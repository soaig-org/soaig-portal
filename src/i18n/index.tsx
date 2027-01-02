import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { fr } from "./fr";
import { explain } from "./messages";

export const LANGUAGES = { en: "English", fr: "Français" } as const;
export type Language = keyof typeof LANGUAGES;

const LANGUAGE_KEY = "soaig.language";
const dictionaries: Record<Language, Record<string, string>> = { en: {}, fr };

export interface I18n {
  language: Language;
  setLanguage(language: Language): void;
  /**
   * Translates an English text. {name} is replaced by the parameter of that name.
   * A text without translation, such as the description of a third-party plugin, stays in English.
   */
  t(text: string, params?: Record<string, string | number>): string;
  /** Translates a message of the Admin API, in words that a person can act on. */
  explain(message: string): string;
  number(value: number, options?: Intl.NumberFormatOptions): string;
  date(value: string): string;
  /** The time of a day, with its seconds. */
  time(value: string): string;
  /** Name of a month such as 2026-12. */
  month(value: string): string;
  /** Time since a date, such as "3 minutes ago". */
  ago(value: string): string;
  /** The same time as a duration, such as "3 min". */
  elapsed(value: string): string;
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
  ["second", 1],
];

/** The time since a date, in the largest unit that fits. */
function since(value: string): { count: number; unit: Intl.RelativeTimeFormatUnit } {
  // The clock of the browser may be behind the one of the control plane.
  const seconds = Math.max(0, Math.round((Date.now() - Date.parse(value)) / 1000));
  const [unit, size] = UNITS.find(([, size]) => seconds >= size) ?? (["second", 1] as const);
  return { count: Math.floor(seconds / size), unit };
}

export function createI18n(language: Language, setLanguage: (language: Language) => void): I18n {
  const relative = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
  const dates = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" });
  const times = new Intl.DateTimeFormat(language, { timeStyle: "medium" });
  const months = new Intl.DateTimeFormat(language, { month: "long", year: "numeric", timeZone: "UTC" });
  const t: I18n["t"] = (text, params = {}) =>
    (dictionaries[language][text] ?? text).replace(/\{(\w+)\}/g, (match, name) =>
      String(params[name] ?? match),
    );
  return {
    language,
    setLanguage,
    t,
    explain: (message) => t(...explain(message)),
    number: (value, options) => new Intl.NumberFormat(language, options).format(value),
    date: (value) => dates.format(new Date(value)),
    time: (value) => times.format(new Date(value)),
    month: (value) => months.format(new Date(`${value}-01T00:00:00Z`)),
    ago(value) {
      const { count, unit } = since(value);
      return relative.format(-count, unit);
    },
    elapsed(value) {
      const { count, unit } = since(value);
      return new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay: "short" }).format(count);
    },
  };
}

function initialLanguage(): Language {
  const wanted = localStorage.getItem(LANGUAGE_KEY) ?? navigator.language.slice(0, 2);
  return wanted in LANGUAGES ? (wanted as Language) : "en";
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const i18n = useMemo(
    () =>
      createI18n(language, (next) => {
        localStorage.setItem(LANGUAGE_KEY, next);
        setLanguage(next);
      }),
    [language],
  );
  return <I18nContext value={i18n}>{children}</I18nContext>;
}

export function useI18n(): I18n {
  const i18n = useContext(I18nContext);
  if (!i18n) throw new Error("useI18n needs an I18nProvider");
  return i18n;
}
