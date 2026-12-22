import { useI18n } from "../i18n";
import { Notice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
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
          <p className="summary">
            <RightsSummary rights={account} />
          </p>
          <Tokens />
          <PasswordForm />
        </>
      ) : (
        <Notice tone="neutral" title={t("You use the administrator token, which belongs to nobody.")}>
          {t("Create a user for each person: the audit log then tells who changed what.")}
        </Notice>
      )}
    </>
  );
}
