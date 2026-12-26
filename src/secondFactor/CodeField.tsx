import type { Ref } from "react";
import { useI18n } from "../i18n";
import { TextField } from "../ui/TextField";

interface CodeFieldProps {
  ref?: Ref<HTMLInputElement>;
  value: string;
  onChange(code: string): void;
}

/** The six digits of an application or of an email. The browser may offer the ones that it received. */
export function CodeField(props: CodeFieldProps) {
  const { t } = useI18n();
  return (
    <TextField
      {...props}
      label={t("Six-digit code")}
      autoComplete="one-time-code"
      inputMode="numeric"
      pattern="[0-9 ]{6,7}"
      title={t("Six digits")}
      required
    />
  );
}
