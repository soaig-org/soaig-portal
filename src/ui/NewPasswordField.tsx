import { useI18n } from "../i18n";
import { TextField } from "./TextField";

interface NewPasswordFieldProps {
  label: string;
  required?: boolean;
  /** Their password opens everything: it is longer. */
  forAdministrator?: boolean;
  value: string;
  onChange(value: string): void;
}

/** A password to choose, with the length that the control plane asks for. */
export function NewPasswordField({ forAdministrator, ...props }: NewPasswordFieldProps) {
  const { t } = useI18n();
  const count = forAdministrator ? 15 : 12;
  return (
    <TextField
      {...props}
      type="password"
      autoComplete="new-password"
      minLength={count}
      maxLength={128}
      help={t("{count} characters or more.", { count })}
    />
  );
}
