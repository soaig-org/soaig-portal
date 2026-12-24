import type { Profile } from "../api/types";

/** First and last name, empty when neither is known. */
export function fullName({ first_name, last_name }: Profile): string {
  return [first_name, last_name].filter(Boolean).join(" ");
}

/** Who someone is, on one line, empty when nothing is known. */
export function identity(profile: Profile): string {
  return [fullName(profile), profile.email].filter(Boolean).join(", ");
}
