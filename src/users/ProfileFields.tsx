import type { Profile } from "../api/types";
import { useI18n } from "../i18n";
import { TextField } from "../ui/TextField";

interface ProfileFieldsProps {
  profile: Profile;
  /** The accounts created before these fields may stay without them. */
  required?: boolean;
  onChange(profile: Profile): void;
}

export function ProfileFields({ profile, required, onChange }: ProfileFieldsProps) {
  const { t } = useI18n();
  // The browser must not offer the details of the administrator who fills the form.
  const common = { autoComplete: "off", required };
  return (
    <>
      <TextField
        {...common}
        label={t("First name")}
        maxLength={100}
        value={profile.first_name ?? ""}
        onChange={(first_name) => onChange({ ...profile, first_name })}
      />
      <TextField
        {...common}
        label={t("Last name")}
        maxLength={100}
        value={profile.last_name ?? ""}
        onChange={(last_name) => onChange({ ...profile, last_name })}
      />
      <TextField
        {...common}
        label={t("Email")}
        type="email"
        maxLength={254}
        value={profile.email ?? ""}
        onChange={(email) => onChange({ ...profile, email })}
      />
    </>
  );
}
