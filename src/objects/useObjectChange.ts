import { useApi } from "../api/session";
import type { Kind, ObjectDocument, StoredObject } from "../api/types";
import { useFleet } from "../fleet/FleetProvider";
import { useI18n } from "../i18n";
import { useToast } from "../ui/Toast";
import { documentOf } from "./document";

/** Changes some fields of an object without its form, then tells what it did or why it failed. */
export function useObjectChange(kind: Kind, onChange: () => void) {
  const { explain } = useI18n();
  const api = useApi();
  const notify = useToast();
  const { refresh } = useFleet();

  return async ({ workspace, name }: StoredObject, fields: ObjectDocument, done: string) => {
    try {
      // Read again: the list may be older than the settings that someone else just saved.
      const current = await api.get(workspace, kind, name);
      await api.replace(workspace, kind, name, { ...documentOf(current), ...fields });
      refresh();
      onChange();
      notify(done);
    } catch (error) {
      notify(explain((error as Error).message));
    }
  };
}
