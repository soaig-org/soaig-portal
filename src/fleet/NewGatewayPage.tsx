import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { Cluster, JoinToken } from "../api/types";
import { useResource } from "../api/useResource";
import { Link } from "../app/router";
import { inMonths } from "../forms/dates";
import { ExpiryField } from "../forms/ExpiryField";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { JoinTokens } from "./JoinTokens";
import { StartGateway } from "./StartGateway";

const USUAL_MONTHS = 3;
/** The control plane refuses a token that lasts more than a year. */
const LONGEST = 365 * 86_400_000;

type Created = JoinToken & { token: string };

/** Gives the token that lets a gateway, or those of a cluster, join this control plane. */
export function NewGatewayPage() {
  const { t } = useI18n();
  const api = useApi();
  const clusters = useResource("clusters", () => api.clusters());
  const tokens = useResource("join-tokens", () => api.joinTokens());
  const [created, setCreated] = useState<Created>();
  const error = clusters.error ?? tokens.error;

  const show = (token: Created) => {
    setCreated(token);
    tokens.reload();
  };
  // A token that works once leaves the list when its gateway has joined.
  const close = () => {
    setCreated(undefined);
    tokens.reload();
  };

  return (
    <>
      <PageHeader title={t("Add a gateway")} parent={{ label: t("Fleet"), to: { page: "fleet" } }} />
      <p className="summary">
        {t("It needs a token, which gives it its certificate. It then renews it alone.")}
      </p>
      {error && <ErrorNotice error={error} />}
      {!clusters.data && !error && <Loading />}
      {clusters.data && <JoinForm clusters={clusters.data} onCreated={show} />}
      {tokens.data && tokens.data.length > 0 && <JoinTokens tokens={tokens.data} onRevoked={tokens.reload} />}
      {created && <StartGateway created={created} onClose={close} />}
    </>
  );
}

interface JoinFormProps {
  clusters: Cluster[];
  onCreated(token: Created): void;
}

function JoinForm({ clusters, onCreated }: JoinFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const clusterId = useId();
  const [first] = clusters;
  const [name, setName] = useState("");
  /** Empty for a single gateway. */
  const [cluster, setCluster] = useState("");
  const [expiresAt, setExpiresAt] = useState<string | undefined>(() => inMonths(USUAL_MONTHS));

  const { onSubmit, error, busy } = useSubmit(async () => {
    const document = cluster ? { name, cluster, expires_at: expiresAt } : { name };
    onCreated(await api.createJoinToken(document));
    setName("");
  });

  return (
    <form className="small-form" onSubmit={onSubmit}>
      {error && <ErrorNotice error={error} />}
      {first ? (
        <Alternatives
          legend={t("What joins with this token")}
          value={cluster ? "cluster" : "gateway"}
          onChange={(value) => setCluster(value === "cluster" ? first.name : "")}
          options={[
            { value: "gateway", label: t("One gateway"), help: t("The token works once, for an hour.") },
            {
              value: "cluster",
              label: t("The gateways of a cluster"),
              help: t("The token works for any number of them, until it ends or you revoke it."),
            },
          ]}
        />
      ) : (
        <p className="hint">
          {t("To add several gateways with one token, create their cluster first.")}{" "}
          <Link to={{ page: "cluster" }}>{t("New cluster")}</Link>
        </p>
      )}
      {cluster && (
        <div className="field">
          <label htmlFor={clusterId}>{t("Cluster")}</label>
          <select id={clusterId} value={cluster} onChange={(e) => setCluster(e.target.value)}>
            {clusters.map((option) => (
              <option key={option.name}>{option.name}</option>
            ))}
          </select>
        </div>
      )}
      <TextField
        label={cluster ? t("Name of the token") : t("Name of the gateway")}
        help={cluster ? undefined : t("It takes the place of a stopped gateway with the same name.")}
        autoComplete="off"
        required
        value={name}
        onChange={setName}
      />
      {cluster && (
        <ExpiryField
          label="Expires at"
          required
          months={USUAL_MONTHS}
          max={new Date(Date.now() + LONGEST).toISOString()}
          value={expiresAt}
          onChange={setExpiresAt}
        />
      )}
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Create a token")}
      </button>
    </form>
  );
}
