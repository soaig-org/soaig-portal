/** The same day in some months, or the last day of a shorter month. */
export function inMonths(months: number): string {
  const date = new Date();
  const day = date.getDate();
  date.setMonth(date.getMonth() + months);
  if (date.getDate() !== day) date.setDate(0);
  return date.toISOString();
}

/** The value of a datetime-local input is in the time zone of the browser. */
export function toLocalInput(value: string): string {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
