import type { AuthenticatorSecret } from "../api/types";
import { useI18n } from "../i18n";
import { CopyButton } from "../ui/CopyButton";
import { QrCode } from "./QrCode";

/** What an authenticator application needs to give the codes of this account. */
export function AuthenticatorSetup({ secret, uri }: AuthenticatorSecret) {
  const { t } = useI18n();
  return (
    <div className="authenticator-setup">
      <p>
        {t(
          "Scan this code with an authenticator application, such as Google Authenticator or Microsoft Authenticator.",
        )}
      </p>
      <QrCode text={uri} />
      <p>{t("No camera? Type this key in the application:")}</p>
      <p className="secret">
        <code>{secret.replace(/(.{4})(?=.)/g, "$1 ")}</code>
        <CopyButton text={secret} />
      </p>
    </div>
  );
}
