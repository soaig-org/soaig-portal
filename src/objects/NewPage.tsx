import { useState } from "react";
import type { Kind, StoredObject } from "../api/types";
import { navigate } from "../app/router";
import { useI18n } from "../i18n";
import { PageHeader } from "../ui/PageHeader";
import { PluginLogo } from "../ui/PluginLogo";
import { SecretDialog } from "../ui/SecretDialog";
import { KIND_DESCRIPTIONS } from "./kinds";
import { NewForm } from "./NewForm";

interface NewPageProps {
  workspace: string;
  kind: Kind;
  preset?: Record<string, string>;
}

export function NewPage({ workspace, kind, preset: initial = {} }: NewPageProps) {
  const { t } = useI18n();
  const [preset, setPreset] = useState(initial);
  const [created, setCreated] = useState<StoredObject>();
  const { title, create } = KIND_DESCRIPTIONS[kind];
  const { plugin } = preset;

  const open = ({ name }: StoredObject) =>
    navigate({ page: "edit", workspace, kind, name }, { replace: true });

  return (
    <>
      <PageHeader
        title={plugin ?? t(create)}
        parent={{ label: t(title), to: { page: "list", workspace, kind } }}
        logo={plugin && <PluginLogo plugin={plugin} />}
      />
      <NewForm
        workspace={workspace}
        kind={kind}
        preset={preset}
        onChoosePlugin={(plugin) => setPreset({ ...preset, plugin })}
        onCreated={(object) => (object.key ? setCreated(object) : open(object))}
      />
      {created && (
        <SecretDialog
          title={t("Copy this key now")}
          secret={String(created.key)}
          onClose={() => open(created)}
        />
      )}
    </>
  );
}
