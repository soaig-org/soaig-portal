import { useI18n } from "../i18n";
import { AuthenticatorSection } from "../secondFactor/AuthenticatorSection";
import { Notice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { identity } from "../users/profile";
import { RightsSummary } from "../users/RightsSummary";
import { useAccount } from "./AccountProvider";
import { PasswordForm } from "./PasswordForm";
import { Tokens } from "./Tokens";

export function AccountPage() {
  const { t } = useI18n();
  const account = useAccount();
  return (
    <>
      <PageHeader title={account.name} />
      {account.isUser ? (
        <>
          {identity(account) && <p className="summary">{identity(account)}</p>}
          <p className="summary">
            <RightsSummary rights={account} />
          </p>
          {account.external ? (
            <p>{t("The identity provider of your company manages this account and its rights.")}</p>
          ) : (
            <>
              <Tokens />
              <PasswordForm />
              {account.authenticator && <AuthenticatorSection {...account.authenticator} />}
            </>
          )}
        </>
      ) : (
        <Notice tone="neutral" title={t("You use the administrator token, which belongs to nobody.")}>
          {t("Create a user for each person: the audit log then tells who changed what.")}
        </Notice>
      )}
    </>
  );
}
