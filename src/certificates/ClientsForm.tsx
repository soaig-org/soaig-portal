import { useState } from "react";
import { useApi } from "../api/session";
import type { Workspace } from "../api/types";
import { useI18n } from "../i18n";
import { Alternatives } from "../ui/Alternatives";
import { useToast } from "../ui/Toast";
import { SettingForm } from "../workspaces/SettingForm";
import { PemField } from "./PemField";

interface ClientsFormProps {
  workspace: Workspace;
  onSaved(): void;
}

/** Chooses who may call the domains of a workspace: everyone, or who has a certificate. */
export function ClientsForm({ workspace, onSaved }: ClientsFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { name, client_authorities: saved } = workspace;
  const [required, setRequired] = useState(saved !== null);
  const [authorities, setAuthorities] = useState(saved ?? "");

  const save = async () => {
    await api.updateWorkspace(name, { client_authorities: required ? authorities : null });
    onSaved();
    notify(t("The certificates of {name} are saved.", { name }));
  };
  return (
    <SettingForm onSave={save}>
      <Alternatives
        legend={t("Who may call the domains")}
        value={required ? "some" : "all"}
        onChange={(value) => setRequired(value === "some")}
        options={[
          {
            value: "all",
            label: t("Every client"),
            help: t("The plugins still decide, with a key for instance."),
          },
          {
            value: "some",
            label: t("Only the clients that have a certificate"),
            help: t(
              "Mutual TLS: the gateways refuse the others, and the calls without HTTPS. The clients must reach the gateways directly: a load balancer that ends TLS hides their certificate. Update every gateway to 0.11.0 first.",
            ),
          },
        ]}
      />
      {required && (
        <PemField
          label={t("Authorities of the clients")}
          fileLabel={t("Authorities file")}
          help={t("Who signs their certificates, in PEM, up to the root.")}
          value={authorities}
          onChange={setAuthorities}
        />
      )}
    </SettingForm>
  );
}
