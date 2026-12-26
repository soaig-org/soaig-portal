import { useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { ErrorNotice, ReadOnlyNotice } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { TextField } from "../ui/TextField";
import { useSubmit } from "../ui/useSubmit";
import { FirstCall } from "./FirstCall";
import { type Published, publish } from "./publish";

/** Publishes an API with three answers, instead of a service, a route, a plugin, a consumer and a key. */
export function PublishPage({ workspace }: { workspace: string }) {
  const { t } = useI18n();
  const mayEdit = useAccount().mayEdit(workspace);
  const [published, setPublished] = useState<Published>();
  return (
    <>
      <PageHeader
        title={published ? t("Your API is published") : t("Publish an API")}
        parent={{ label: t("Services"), to: { page: "list", workspace, kind: "services" } }}
      />
      {!mayEdit && <ReadOnlyNotice />}
      {mayEdit && !published && <PublishForm workspace={workspace} onPublished={setPublished} />}
      {published && <FirstCall workspace={workspace} published={published} />}
    </>
  );
}

interface PublishFormProps {
  workspace: string;
  onPublished(published: Published): void;
}

function PublishForm({ workspace, onPublished }: PublishFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const { refresh } = useFleet();
  const [source, setSource] = useState<"mine" | "sample">("mine");
  const [address, setAddress] = useState("");
  const [path, setPath] = useState("/hello");
  const [access, setAccess] = useState<"key" | "open">("key");
  const { onSubmit, onChange, error, busy } = useSubmit(async () => {
    const target = source === "mine" ? address.trim() : undefined;
    const published = await publish(api, workspace, { address: target, path, needsKey: access === "key" });
    refresh();
    onPublished(published);
  });

  return (
    <form className="small-form" onSubmit={onSubmit} onChange={onChange}>
      {error && <ErrorNotice error={error} />}
      <Alternatives<"mine" | "sample">
        legend={t("API")}
        value={source}
        onChange={setSource}
        options={[
          { value: "mine", label: t("One of mine"), help: t("The gateways call its address.") },
          {
            value: "sample",
            label: t("A sample"),
            help: t("The gateway answers itself with a short text, to try."),
          },
        ]}
      />
      {source === "mine" && (
        <TextField
          label={t("Address of the API")}
          type="url"
          pattern="https?://.+"
          placeholder="https://api.example.com"
          title={t("It starts with http:// or https://")}
          required
          value={address}
          onChange={setAddress}
          help={t(
            "As the gateways see it. In a container, localhost is the container: write host.docker.internal for a program of the same machine.",
          )}
        />
      )}
      <TextField
        label={t("Public path")}
        pattern="/[A-Za-z0-9._~\/\-]*"
        title={t("It starts with / and has no space")}
        autoComplete="off"
        required
        value={path}
        onChange={setPath}
        help={t("The calls to this path of the gateways go to the API.")}
      />
      <Alternatives<"key" | "open">
        legend={t("Who may call it")}
        value={access}
        onChange={setAccess}
        options={[
          { value: "key", label: t("Those who have a key"), help: t("You receive the first key now.") },
          { value: "open", label: t("Everyone"), help: t("Everyone who reaches the gateways.") },
        ]}
      />
      <button type="submit" className="button primary" aria-disabled={busy}>
        {t("Publish")}
      </button>
    </form>
  );
}
