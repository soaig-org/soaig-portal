import { useId, useState } from "react";
import { useApi } from "../api/session";
import type { Cluster, PluginManifest, SignUp } from "../api/types";
import { useResource } from "../api/useResource";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { ErrorNotice, Loading, Notice } from "../ui/Feedback";
import { LinesField } from "../ui/LinesField";
import { listOf } from "../ui/listOf";
import { PageHeader } from "../ui/PageHeader";
import { TextField } from "../ui/TextField";
import { useToast } from "../ui/Toast";
import { useSubmit } from "../ui/useSubmit";
import { PluginChoice } from "../workspaces/PluginChoice";

/** Who may create their own account and workspace, and what they get. */
export function SignUpPage() {
  const { t } = useI18n();
  const api = useApi();
  const { data, error } = useResource("sign-up", async () => {
    const [signUp, manifests, clusters] = await Promise.all([
      api.signUp(),
      api.pluginManifests(),
      api.clusters(),
    ]);
    return { signUp, manifests, clusters };
  });
  return (
    <>
      <PageHeader title={t("Self-service sign-up")} parent={{ label: t("Users"), to: { page: "users" } }} />
      <p className="summary">
        {t("People create their own account, and a workspace that they edit. They see no other one.")}
      </p>
      {error && <ErrorNotice error={error} />}
      {!data && !error && <Loading />}
      {data && <SignUpForm {...data} />}
    </>
  );
}

interface SignUpFormProps {
  signUp: SignUp;
  manifests: PluginManifest[];
  clusters: Cluster[];
}

function SignUpForm({ signUp, manifests, clusters }: SignUpFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const [enabled, setEnabled] = useState(signUp.enabled);
  const [domains, setDomains] = useState(signUp.email_domains.join("\n"));
  const [hostDomain, setHostDomain] = useState(signUp.host_domain);
  const [plugins, setPlugins] = useState(signUp.plugins);
  const [cluster, setCluster] = useState(signUp.cluster);
  const { onSubmit, onChange, error, busy } = useSubmit(async () => {
    await api.saveSignUp({
      enabled,
      email_domains: listOf(domains),
      host_domain: hostDomain,
      plugins,
      cluster,
    });
    notify(t("The sign-up is saved."));
  });

  return (
    <form className="small-form" onSubmit={onSubmit} onChange={onChange}>
      {!signUp.available && (
        <Notice tone="warning" title={t("Nobody can sign up for now.")}>
          {t(
            "Set SOAIG_PUBLIC_URL on the control plane, and SOAIG_SMTP_SERVER or an identity provider: each person proves who they are.",
          )}
        </Notice>
      )}
      {error && <ErrorNotice error={error} />}
      <Alternatives<"closed" | "open">
        legend={t("Who creates the accounts")}
        value={enabled ? "open" : "closed"}
        onChange={(value) => setEnabled(value === "open")}
        options={[
          { value: "closed", label: t("Administrators only"), help: t("The accounts that exist stay.") },
          {
            value: "open",
            label: t("Everyone in the domains below"),
            help: t(
              "They can make the gateways call any address of your network: only open it to people you trust.",
            ),
          },
        ]}
      />
      <LinesField
        label={t("Email domains")}
        help={t("One per line, such as example.com. Each person proves that they own their address.")}
        value={domains}
        onChange={setDomains}
      />
      <TextField
        label={t("Domain of the workspaces")}
        placeholder="apis.example.com"
        autoComplete="off"
        value={hostDomain}
        onChange={setHostDomain}
        help={t("The workspace shop only serves shop.{domain}. Point *.{domain} to your gateways.", {
          domain: hostDomain || "apis.example.com",
        })}
      />
      <ClusterField clusters={clusters} value={cluster} onChange={setCluster} />
      <PluginChoice
        legend={t("What the new workspaces may use")}
        manifests={manifests}
        value={plugins}
        onChange={setPlugins}
      />
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Save")}
      </button>
    </form>
  );
}

interface ClusterFieldProps {
  clusters: Cluster[];
  value: string | null;
  onChange(cluster: string | null): void;
}

/** Without a cluster, there is nothing to choose. */
function ClusterField({ clusters, value, onChange }: ClusterFieldProps) {
  const { t } = useI18n();
  const id = useId();
  if (clusters.length === 0) return null;
  return (
    <div className="field">
      <label htmlFor={id}>{t("Cluster that serves them")}</label>
      <select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">{t("Only the gateways without cluster")}</option>
        {clusters.map(({ name }) => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </div>
  );
}
