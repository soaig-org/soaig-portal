import type { JsonSchema } from "../api/types";
import { useI18n } from "../i18n";
import { Icon } from "../ui/Icon";
import { PropertyFields } from "./SchemaField";
import { emptyValue, joinPath } from "./schema";

interface RowsInputProps {
  /** Schema of one row. */
  items: JsonSchema;
  value: unknown[];
  onChange(value: unknown[]): void;
  path: string;
}

/** Edits a list of objects, such as the targets of an upstream. */
export function RowsInput({ items, value, onChange, path }: RowsInputProps) {
  const { t } = useI18n();
  return (
    <div className="rows">
      {value.map((row, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows have no identity, and their fields no state
        <div key={index} className="row">
          <PropertyFields
            schema={items}
            value={row}
            onChange={(next) => onChange(value.with(index, next))}
            path={joinPath(path, index)}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={t("Remove row {number}", { number: index + 1 })}
            onClick={() => onChange(value.toSpliced(index, 1))}
          >
            <Icon name="close" />
          </button>
        </div>
      ))}
      <button type="button" className="button small" onClick={() => onChange([...value, emptyValue(items)])}>
        <Icon name="plus" /> {t("Add")}
      </button>
    </div>
  );
}
