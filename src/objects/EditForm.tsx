import { useMemo, useState } from "react";
import { useApi } from "../api/session";
import type { Kind, ObjectDocument, StoredObject } from "../api/types";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { MoreAboutPlugin } from "../plugins/AboutPlugin";
import { ErrorNotice, Loading } from "../ui/Feedback";
import { useToast } from "../ui/Toast";
import { documentOf } from "./document";
import { formReferences, formSchema, settingsReferences } from "./formSchema";
import { ObjectForm } from "./ObjectForm";
import { useFormResources } from "./useFormResources";

interface EditFormProps {
  kind: Kind;
  object: StoredObject;
  /** Fields that the page around the form already decides. */
  hidden?: string[];
  /** Whether another tab of the page hides the form. */
  isHidden?: boolean;
  onSaved(): void;
}

/** The form of an object that exists. */
export function EditForm({ kind, object, hidden, isHidden, onSaved }: EditFormProps) {
  const { t } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();
  const { workspace, name } = object;
  const { data: resources, error } = useFormResources(workspace, kind);
  const [openedAt] = useState(object.updated_at);
  const initial = useMemo(() => documentOf(object), [object]);

  const save = async (document: ObjectDocument) => {
    // Saving replaces the whole object: it must not undo what someone else just did.
    const current = await api.get(workspace, kind, name);
    if (current.updated_at !== object.updated_at)
      throw new Error(
        "Someone changed this object since you opened it. Reload the page, then edit it again.",
      );
    await api.replace(workspace, kind, name, document);
    refresh();
    onSaved();
    notify(t("{name} is saved. The gateways apply it within seconds.", { name }));
  };

  if (error) return <ErrorNotice error={error} />;
  if (!resources) return <Loading />;
  const manifest = resources.manifests.find((candidate) => candidate.name === initial.plugin);
  const placement = kind === "plugins" && initial.paths ? "paths" : "objects";
  const schema = formSchema(kind, resources.schema, { isNew: false, manifest, placement, hidden });
  return (
    <>
      {manifest && <MoreAboutPlugin plugin={manifest} />}
      <ObjectForm
        // Starts again from what was saved: the control plane fills in the default values.
        key={object.updated_at}
        workspace={workspace}
        kind={kind}
        schema={schema}
        references={formReferences(schema, resources.candidates)}
        entities={settingsReferences(resources.candidates, manifest)}
        inheritedBy={resources.inheritedBy}
        initial={initial}
        submitLabel="Save"
        isSaved={object.updated_at !== openedAt}
        isHidden={isHidden}
        onSave={save}
      />
    </>
  );
}
