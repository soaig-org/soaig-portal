import { useMemo, useState } from "react";
import { useAccount } from "../account/AccountProvider";
import { useApi } from "../api/session";
import type { Kind, ObjectDocument } from "../api/types";
import { useResource } from "../api/useResource";
import { Link, navigate } from "../app/router";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { DeleteDialog } from "../ui/DeleteDialog";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { PageHeader } from "../ui/PageHeader";
import { PluginLogo } from "../ui/PluginLogo";
import { useToast } from "../ui/Toast";
import { useIsAllowed } from "../workspaces/WorkspacesProvider";
import { documentOf } from "./document";
import { formReferences, formSchema } from "./formSchema";
import { KIND_DESCRIPTIONS } from "./kinds";
import { ObjectForm } from "./ObjectForm";
import { RelatedObjects } from "./RelatedObjects";
import { useFormResources } from "./useFormResources";

export function EditPage({ workspace, kind, name }: { workspace: string; kind: Kind; name: string }) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const { mayEdit } = useAccount();
  const mayUseMcp = useIsAllowed(workspace, "mcp");
  const form = useFormResources(workspace, kind);
  const object = useResource(`${workspace}/${kind}/${name}`, () => api.get(workspace, kind, name));
  const [isDeleting, setIsDeleting] = useState(false);

  const { title, deletion } = KIND_DESCRIPTIONS[kind];
  const collection = { page: "list", workspace, kind } as const;
  const error = object.error ?? form.error;
  const initial = useMemo(() => object.data && documentOf(object.data), [object.data]);

  const plugin = initial?.plugin as string | undefined;

  const save = async (document: ObjectDocument) => {
    // Saving replaces the whole object: it must not undo what someone else just did.
    const current = await api.get(workspace, kind, name);
    if (current.updated_at !== object.data?.updated_at)
      throw new Error(
        "Someone changed this object since you opened it. Reload the page, then edit it again.",
      );
    await api.replace(workspace, kind, name, document);
    refresh();
    object.reload();
    notify(t("{name} is saved. The gateways apply it within seconds.", { name }));
  };
  const remove = async () => {
    await api.delete(workspace, kind, name);
    refresh();
    notify(t("{name} is deleted.", { name }));
    navigate(collection, { replace: true });
  };

  const renderForm = () => {
    if (!initial || !form.data) return null;
    const manifest = form.data.manifests.find((candidate) => candidate.name === initial.plugin);
    const schema = formSchema(kind, form.data.schema, false, manifest);
    return (
      <ObjectForm
        // Starts again from what was saved: the control plane fills in the default values.
        key={object.data?.updated_at}
        workspace={workspace}
        kind={kind}
        schema={schema}
        references={formReferences(schema, form.data.candidates)}
        initial={initial}
        submitLabel="Save"
        onSave={save}
      />
    );
  };

  return (
    <>
      <PageHeader
        title={name}
        parent={{ label: t(title), to: collection }}
        logo={plugin && <PluginLogo plugin={plugin} />}
      >
        {kind === "services" && mayUseMcp && (
          <Link to={{ page: "mcp", workspace, service: name }} className="button">
            {t("Expose as MCP")}
          </Link>
        )}
        <Link to={{ page: "audit", filter: { workspace, kind: kind.slice(0, -1), name } }} className="button">
          {t("History")}
        </Link>
        {object.data && mayEdit(workspace) && (
          <button type="button" className="button danger" onClick={() => setIsDeleting(true)}>
            {t("Delete")}
          </button>
        )}
      </PageHeader>
      {plugin && <p className="summary">{plugin}</p>}
      {error && <ErrorNotice error={error} />}
      {!error && !(initial && form.data) && <Loading />}
      {renderForm()}
      {object.data && <RelatedObjects workspace={workspace} kind={kind} name={name} />}
      {isDeleting && (
        <DeleteDialog
          name={name}
          consequence={t(deletion)}
          onDelete={remove}
          onClose={() => setIsDeleting(false)}
        />
      )}
    </>
  );
}
