import { useId, useMemo } from "react";
import { useI18n } from "../i18n";
import { countryNames } from "./countries";
import { ListInput, type ListInputProps } from "./ListInput";

/** Stands for the addresses whose country is not known. */
const UNKNOWN = "XX";

/** Edits a list of countries: people read and find names, and the document holds codes of two letters. */
export function CountriesInput(props: Omit<ListInputProps, "list" | "normalize" | "describe">) {
  const { t, language } = useI18n();
  const id = useId();
  const names = useMemo(
    () => new Map([...countryNames(language), [UNKNOWN, t("Unknown country")]]),
    [language, t],
  );
  return (
    <>
      <ListInput
        {...props}
        list={id}
        normalize={(text) => text.toUpperCase()}
        describe={(code) => (names.has(code) ? `${names.get(code)} (${code})` : code)}
      />
      <datalist id={id}>
        {[...names].map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </datalist>
    </>
  );
}
