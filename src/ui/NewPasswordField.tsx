import { useI18n } from "../i18n";
import { TextField } from "./TextField";

interface NewPasswordFieldProps {
  label: string;
  required?: boolean;
  value: string;
  onChange(value: string): void;
}

/** A password to choose, with the length that the control plane asks for. */
export function NewPasswordField(props: NewPasswordFieldProps) {
  const { t } = useI18n();
  return (
    <TextField
      {...props}
      type="password"
      autoComplete="new-password"
      minLength={12}
      maxLength={128}
      help={t("12 characters or more.")}
    />
  );
}
