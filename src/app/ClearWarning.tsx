import { useI18n } from "../i18n";
import { Notice } from "../ui/Feedback";

const THIS_MACHINE = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/;

/** Warns whoever is about to send a password that anybody on the way can read. */
export function ClearWarning({ address = location }: { address?: Pick<Location, "protocol" | "hostname"> }) {
  const { t } = useI18n();
  if (address.protocol !== "http:" || THIS_MACHINE.test(address.hostname)) return null;
  return (
    <Notice tone="warning">
      {t("This page is not in HTTPS: others on the network can read your password.")}
    </Notice>
  );
}
