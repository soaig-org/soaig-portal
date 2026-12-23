import { useI18n } from "../i18n";

const MOST_DIGITS = 12;

/** Digits after the point that keep the first ones of an amount: a call often costs less than a cent. */
const digitsOf = (amount: number) =>
  amount > 0 && amount < 1 ? Math.min(MOST_DIGITS, 3 - Math.floor(Math.log10(amount))) : undefined;

/** Writes an amount in its currency. */
export function useMoney(): (amount: number, currency: string) => string {
  const { number } = useI18n();
  return (amount, currency) =>
    number(amount, { style: "currency", currency, maximumFractionDigits: digitsOf(amount) });
}
