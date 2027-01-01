import type { ReactNode } from "react";
import { useI18n } from "../i18n";
import { Notice } from "../ui/Feedback";

const THIS_MACHINE = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/;

interface Props {
  address?: Pick<Location, "protocol" | "hostname">;
}

const isInClear = ({ protocol, hostname }: Pick<Location, "protocol" | "hostname">) =>
  protocol === "http:" && !THIS_MACHINE.test(hostname);

/** Warns whoever is about to send a password that anybody on the way can read. */
export function ClearWarning({ address = location }: Props) {
  const { t } = useI18n();
  if (!isInClear(address)) return null;
  return (
    <Notice tone="warning">
      {t("This page is not in HTTPS: others on the network can read your password.")}
    </Notice>
  );
}

/** Asks for nothing in HTTP when the control plane would refuse it: the password would already be gone. */
export function OnlyInHttps({
  required,
  address = location,
  children,
}: Props & { required: boolean; children: ReactNode }) {
  const { t } = useI18n();
  if (!required || !isInClear(address)) return children;
  return (
    <p>
      {t("This control plane only lets people sign in over HTTPS, or from its own machine on localhost.")}
    </p>
  );
}
