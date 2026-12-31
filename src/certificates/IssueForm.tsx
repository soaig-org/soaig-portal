import { type ReactNode, useState } from "react";
import type { CertificateLife } from "../api/types";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { ErrorNotice } from "../ui/Feedback";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { ClearTextNotice } from "./ClearTextNotice";
import { PemField } from "./PemField";

type KeyFrom = "here" | "elsewhere";

interface IssueFormProps {
  /** How long the certificate lasts, before somebody changes it. */
  days: number;
  /** What to do with a private key created here. */
  hereHelp: string;
  /** The choice where the owner of the certificate keeps its key. */
  elsewhere: { label: string; help: string };
  onCreate(life: CertificateLife): Promise<void>;
  onClose(): void;
  /** Whose certificate it is. */
  children: ReactNode;
}

/** What every certificate signed by Soaig asks for: its duration, and who creates its key. */
export function IssueForm(props: IssueFormProps) {
  const { hereHelp, elsewhere, onCreate, onClose, children } = props;
  const { t } = useI18n();
  const [days, setDays] = useState(String(props.days));
  const [keyFrom, setKeyFrom] = useState<KeyFrom>("here");
  const [request, setRequest] = useState("");
  const { onSubmit, error, busy } = useSubmit(() =>
    onCreate({ days: Number(days), ...(keyFrom === "elsewhere" && { request }) }),
  );
  return (
    <form className="small-form" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      {children}
      <TextField
        label={t("Valid for, in days")}
        help={t("One year at most. A problem opens 14 days before the end.")}
        type="number"
        min={1}
        max={365}
        required
        value={days}
        onChange={setDays}
      />
      <Alternatives<KeyFrom>
        legend={t("Private key")}
        value={keyFrom}
        onChange={setKeyFrom}
        options={[
          { value: "here", label: t("Created here"), help: hereHelp },
          { value: "elsewhere", ...elsewhere },
        ]}
      />
      {keyFrom === "here" && <ClearTextNotice />}
      {keyFrom === "elsewhere" && (
        <PemField
          label={t("Certificate request")}
          fileLabel={t("Request file")}
          help={t("In PEM. Only its public key counts: the name is the one above.")}
          value={request}
          onChange={setRequest}
        />
      )}
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          {t("Cancel")}
        </button>
        <button type="submit" className="button primary" aria-disabled={busy}>
          {t("Create")}
        </button>
      </div>
    </form>
  );
}
